from fastapi import APIRouter, Depends, HTTPException, status, Query
from app.core.supabase import get_supabase
from app.core.auth import get_current_user, require_staff
from app.models.schemas import (
    AppointmentCreate,
    AppointmentUpdate,
    QueueEntryCreate,
    QueueEntryUpdate,
    InvestigationCreate,
    InvestigationUpdate,
    DentalChartUpdate,
    DentalChartBulkUpdate,
    NotificationCreate,
    ApprovalCreate,
    ApprovalReview,
)
from supabase import Client
from typing import Optional
from datetime import date

router = APIRouter(prefix="/ops", tags=["Operations"])


# ============================================================
# APPOINTMENTS
# ============================================================
@router.get("/appointments")
async def list_appointments(
    date_filter: Optional[str] = Query(None, alias="date"),
    doctor_id: Optional[str] = None,
    patient_id: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    query = db.table("appointments").select("*")

    if user["role"] == "patient":
        # Patients: find their patient record, then filter by patient_id
        patient = (
            db.table("patients")
            .select("id")
            .eq("user_id", user["id"])
            .limit(1)
            .execute()
        )
        if patient.data:
            query = query.eq("patient_id", patient.data[0]["id"])
        else:
            return {"data": []}

    if date_filter:
        query = query.eq("appointment_date", date_filter)
    if doctor_id:
        query = query.eq("doctor_id", doctor_id)
    if patient_id:
        query = query.eq("patient_id", patient_id)
    if status_filter:
        query = query.eq("status", status_filter)

    result = query.order("appointment_date", desc=True).execute()
    return {"data": result.data}


@router.post("/appointments", status_code=status.HTTP_201_CREATED)
async def create_appointment(
    data: AppointmentCreate,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    appt_data = data.model_dump(exclude_none=True)
    if "appointment_date" in appt_data:
        appt_data["appointment_date"] = appt_data["appointment_date"].isoformat()
    result = db.table("appointments").insert(appt_data).execute()
    return result.data[0] if result.data else {}


@router.patch("/appointments/{appointment_id}")
async def update_appointment(
    appointment_id: str,
    data: AppointmentUpdate,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    update_data = data.model_dump(exclude_none=True)
    if "appointment_date" in update_data:
        update_data["appointment_date"] = update_data["appointment_date"].isoformat()
    result = (
        db.table("appointments")
        .update(update_data)
        .eq("id", appointment_id)
        .execute()
    )
    return result.data[0] if result.data else {}


@router.delete("/appointments/{appointment_id}")
async def delete_appointment(
    appointment_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    db.table("appointments").delete().eq("id", appointment_id).execute()
    return {"message": "Appointment deleted"}


# ============================================================
# QUEUE
# ============================================================
@router.get("/queue")
async def get_queue(
    queue_date: Optional[str] = None,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    target_date = queue_date or date.today().isoformat()
    result = (
        db.table("queue_entries")
        .select("*")
        .eq("queue_date", target_date)
        .order("checked_in_at")
        .execute()
    )

    # Group by status
    waiting = [e for e in result.data if e["status"] == "waiting"]
    in_consultation = [e for e in result.data if e["status"] == "in_consultation"]
    completed = [e for e in result.data if e["status"] == "completed"]

    return {
        "waiting": waiting,
        "in_consultation": in_consultation,
        "completed": completed,
    }


@router.post("/queue", status_code=status.HTTP_201_CREATED)
async def add_to_queue(
    data: QueueEntryCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    entry_data = data.model_dump(exclude_none=True)
    result = db.table("queue_entries").insert(entry_data).execute()
    return result.data[0] if result.data else {}


@router.patch("/queue/{entry_id}")
async def update_queue_entry(
    entry_id: str,
    data: QueueEntryUpdate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    update_data = data.model_dump(exclude_none=True)

    # Auto-set timestamps based on status
    if update_data.get("status") == "in_consultation":
        update_data["called_at"] = "now()"
    elif update_data.get("status") == "completed":
        update_data["completed_at"] = "now()"

    result = (
        db.table("queue_entries")
        .update(update_data)
        .eq("id", entry_id)
        .execute()
    )
    return result.data[0] if result.data else {}


# ============================================================
# INVESTIGATIONS
# ============================================================
@router.get("/investigations")
async def list_investigations(
    patient_id: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    query = db.table("investigations").select("*")
    if patient_id:
        query = query.eq("patient_id", patient_id)
    if status_filter:
        query = query.eq("status", status_filter)
    result = query.order("requested_at", desc=True).execute()
    return {"data": result.data}


@router.post("/investigations", status_code=status.HTTP_201_CREATED)
async def create_investigation(
    data: InvestigationCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    inv_data = data.model_dump(exclude_none=True)
    inv_data["requested_by"] = user["id"]
    inv_data["requested_by_name"] = user.get("name", "")
    result = db.table("investigations").insert(inv_data).execute()
    return result.data[0] if result.data else {}


@router.patch("/investigations/{investigation_id}")
async def update_investigation(
    investigation_id: str,
    data: InvestigationUpdate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    update_data = data.model_dump(exclude_none=True)
    if update_data.get("status") == "completed":
        update_data["completed_by"] = user["id"]
    result = (
        db.table("investigations")
        .update(update_data)
        .eq("id", investigation_id)
        .execute()
    )
    return result.data[0] if result.data else {}


# ============================================================
# DENTAL CHART
# ============================================================
@router.get("/dental-chart/{patient_id}")
async def get_dental_chart(
    patient_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    result = (
        db.table("dental_charts")
        .select("*")
        .eq("patient_id", patient_id)
        .execute()
    )
    # Convert to map {tooth_number: condition}
    chart = {}
    for entry in result.data:
        chart[entry["tooth_number"]] = entry["condition"]
    return chart


@router.put("/dental-chart")
async def update_dental_chart(
    data: DentalChartBulkUpdate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    for entry in data.entries:
        db.table("dental_charts").upsert(
            {
                "patient_id": data.patient_id,
                "tooth_number": entry.tooth_number,
                "condition": entry.condition,
                "updated_by": user["id"],
            },
            on_conflict="patient_id,tooth_number",
        ).execute()
    return {"message": "Dental chart updated"}


# ============================================================
# NOTIFICATIONS
# ============================================================
@router.get("/notifications")
async def get_notifications(
    unread_only: bool = False,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    query = db.table("notifications").select("*").eq("user_id", user["id"])
    if unread_only:
        query = query.eq("read", False)
    result = query.order("created_at", desc=True).limit(50).execute()
    return {"data": result.data}


@router.post("/notifications")
async def create_notification(
    data: NotificationCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    result = db.table("notifications").insert(data.model_dump()).execute()
    return result.data[0] if result.data else {}


@router.patch("/notifications/{notification_id}/read")
async def mark_notification_read(
    notification_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    db.table("notifications").update({"read": True}).eq(
        "id", notification_id
    ).execute()
    return {"message": "Notification marked as read"}


@router.patch("/notifications/read-all")
async def mark_all_notifications_read(
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    db.table("notifications").update({"read": True}).eq(
        "user_id", user["id"]
    ).eq("read", False).execute()
    return {"message": "All notifications marked as read"}


@router.delete("/notifications/{notification_id}")
async def delete_notification(
    notification_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    db.table("notifications").delete().eq("id", notification_id).execute()
    return {"message": "Notification deleted"}


# ============================================================
# APPROVALS
# ============================================================
@router.get("/approvals")
async def list_approvals(
    status_filter: Optional[str] = Query(None, alias="status"),
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    query = db.table("approvals").select("*")
    if status_filter:
        query = query.eq("status", status_filter)
    result = query.order("created_at", desc=True).execute()
    return {"data": result.data}


@router.post("/approvals", status_code=status.HTTP_201_CREATED)
async def create_approval(
    data: ApprovalCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    approval_data = data.model_dump(exclude_none=True)
    approval_data["submitted_by"] = user["id"]
    approval_data["submitted_by_name"] = user.get("name", "")
    result = db.table("approvals").insert(approval_data).execute()
    return result.data[0] if result.data else {}


@router.patch("/approvals/{approval_id}/review")
async def review_approval(
    approval_id: str,
    data: ApprovalReview,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    # Only senior roles can review
    allowed_roles = ["senior_resident", "asst_professor", "assoc_professor", "hod"]
    if user["role"] not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only senior staff can review approvals",
        )

    update_data = {
        "status": data.status,
        "feedback": data.feedback,
        "reviewed_by": user["id"],
        "reviewed_by_name": user.get("name", ""),
    }
    result = (
        db.table("approvals")
        .update(update_data)
        .eq("id", approval_id)
        .execute()
    )
    return result.data[0] if result.data else {}
