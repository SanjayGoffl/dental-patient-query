from fastapi import APIRouter, Depends, HTTPException, status, Query
from app.core.supabase import get_supabase
from app.core.auth import get_current_user, require_staff
from app.models.schemas import PatientCreate, PatientUpdate
from supabase import Client
from typing import Optional

router = APIRouter(prefix="/patients", tags=["Patients"])


@router.get("/")
async def list_patients(
    status_filter: Optional[str] = Query(None, alias="status"),
    search: Optional[str] = None,
    department: Optional[str] = None,
    assigned_to: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """List patients with optional filters."""
    try:
        query = db.table("patients").select("*")

        if user["role"] == "patient":
            # Patients can only see their own record
            query = query.eq("user_id", user["id"])
        else:
            if status_filter:
                query = query.eq("status", status_filter)
            if department:
                query = query.eq("department", department)
            if assigned_to:
                query = query.eq("assigned_to", assigned_to)
            if search:
                query = query.or_(
                    f"first_name.ilike.%{search}%,last_name.ilike.%{search}%,uhid.ilike.%{search}%,phone.ilike.%{search}%"
                )

        result = (
            query.order("created_at", desc=True).range(offset, offset + limit - 1).execute()
        )
        return {"data": result.data, "count": len(result.data)}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch patients: {str(e)}",
        )


@router.get("/{patient_id}")
async def get_patient(
    patient_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Get a single patient by ID."""
    try:
        result = (
            db.table("patients").select("*").eq("id", patient_id).single().execute()
        )
        if not result.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found"
            )
        return result.data
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to fetch patient: {str(e)}",
        )


@router.post("/", status_code=status.HTTP_201_CREATED)
async def create_patient(
    data: PatientCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    """Register a new patient (staff only)."""
    try:
        patient_data = data.model_dump(exclude_none=True)
        # Convert date to string for JSON
        if "dob" in patient_data and patient_data["dob"]:
            patient_data["dob"] = patient_data["dob"].isoformat()

        result = db.table("patients").insert(patient_data).execute()
        return result.data[0] if result.data else {}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to create patient: {str(e)}",
        )


@router.patch("/{patient_id}")
async def update_patient(
    patient_id: str,
    data: PatientUpdate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    """Update patient information (staff only)."""
    try:
        update_data = data.model_dump(exclude_none=True)
        if not update_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update"
            )
        # Convert date to string
        if "dob" in update_data and update_data["dob"]:
            update_data["dob"] = update_data["dob"].isoformat()

        result = (
            db.table("patients")
            .update(update_data)
            .eq("id", patient_id)
            .execute()
        )
        return result.data[0] if result.data else {}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update patient: {str(e)}",
        )


@router.delete("/{patient_id}")
async def delete_patient(
    patient_id: str,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    """Delete a patient record (staff only)."""
    try:
        db.table("patients").delete().eq("id", patient_id).execute()
        return {"message": "Patient deleted successfully"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete patient: {str(e)}",
        )
