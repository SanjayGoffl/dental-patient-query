from fastapi import APIRouter, Depends, HTTPException, Query
from app.core.supabase import get_supabase
from app.core.auth import require_role
from supabase import Client
from datetime import date, timedelta

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/dashboard")
async def get_dashboard_analytics(
    user=Depends(require_role("hod", "assoc_professor", "asst_professor", "op_incharge")),
    db: Client = Depends(get_supabase),
):
    """Get dashboard analytics (senior staff only)."""
    try:
        # Total patients
        patients = db.table("patients").select("id", count="exact").execute()
        total_patients = patients.count or 0

        # Active cases (not completed/closed)
        active = (
            db.table("patients")
            .select("id", count="exact")
            .not_.in_("status", ["completed", "closed"])
            .execute()
        )
        active_cases = active.count or 0

        # Today's appointments
        today = date.today().isoformat()
        today_appointments = (
            db.table("appointments")
            .select("id", count="exact")
            .eq("appointment_date", today)
            .execute()
        )
        today_count = today_appointments.count or 0

        # Pending approvals
        pending = (
            db.table("approvals")
            .select("id", count="exact")
            .eq("status", "pending")
            .execute()
        )
        pending_approvals = pending.count or 0

        # Status distribution
        all_patients = db.table("patients").select("status").execute()
        status_dist = {}
        for p in all_patients.data:
            s = p["status"]
            status_dist[s] = status_dist.get(s, 0) + 1

        # Department distribution
        dept_patients = db.table("patients").select("department").execute()
        dept_dist = {}
        for p in dept_patients.data:
            d = p.get("department") or "Unassigned"
            dept_dist[d] = dept_dist.get(d, 0) + 1

        return {
            "kpis": {
                "total_patients": total_patients,
                "active_cases": active_cases,
                "today_appointments": today_count,
                "pending_approvals": pending_approvals,
            },
            "status_distribution": status_dist,
            "department_distribution": dept_dist,
        }
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Analytics failed: {str(e)}"
        )


@router.get("/staff-performance")
async def get_staff_performance(
    user=Depends(require_role("hod", "assoc_professor")),
    db: Client = Depends(get_supabase),
):
    """Get staff performance metrics (HOD/Associate Professor only)."""
    try:
        # Get all staff profiles
        staff = (
            db.table("profiles")
            .select("id, name, role, department")
            .neq("role", "patient")
            .execute()
        )

        performance = []
        for member in staff.data:
            # Count assigned patients
            assigned = (
                db.table("patients")
                .select("id", count="exact")
                .eq("assigned_to", member["id"])
                .execute()
            )
            # Count completed cases
            completed = (
                db.table("patients")
                .select("id", count="exact")
                .eq("assigned_to", member["id"])
                .in_("status", ["completed", "closed"])
                .execute()
            )
            total = assigned.count or 0
            done = completed.count or 0

            performance.append(
                {
                    "name": member["name"],
                    "role": member["role"],
                    "department": member.get("department", ""),
                    "total_cases": total,
                    "completed": done,
                    "pending": total - done,
                    "completion_rate": round(done / total * 100, 1) if total > 0 else 0,
                }
            )

        return {"data": performance}
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Staff performance failed: {str(e)}"
        )


@router.get("/monthly-trends")
async def get_monthly_trends(
    months: int = 6,
    user=Depends(require_role("hod", "assoc_professor", "asst_professor", "op_incharge")),
    db: Client = Depends(get_supabase),
):
    """Get monthly patient/case trends."""
    try:
        # Get patients created in the last N months
        start_date = (date.today() - timedelta(days=months * 30)).isoformat()
        patients = (
            db.table("patients")
            .select("created_at, status")
            .gte("created_at", start_date)
            .execute()
        )

        # Group by month
        monthly = {}
        for p in patients.data:
            month = p["created_at"][:7]  # YYYY-MM
            if month not in monthly:
                monthly[month] = {"patients": 0, "completed": 0}
            monthly[month]["patients"] += 1
            if p["status"] in ["completed", "closed"]:
                monthly[month]["completed"] += 1

        trends = [
            {"month": m, "patients": d["patients"], "completed": d["completed"]}
            for m, d in sorted(monthly.items())
        ]

        return {"data": trends}
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Monthly trends failed: {str(e)}"
        )
