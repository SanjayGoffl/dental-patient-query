from fastapi import APIRouter, Depends, HTTPException, status, Query
from app.core.supabase import get_supabase
from app.core.auth import get_current_user, require_staff
from app.models.schemas import (
    VitalSignsCreate,
    CaseHistoryCreate,
    CaseHistoryUpdate,
    ClinicalExamCreate,
    ClinicalExamUpdate,
    DiagnosisCreate,
    DiagnosisUpdate,
    TreatmentPlanCreate,
    TreatmentPlanUpdate,
    PrescriptionCreate,
    ConsentCreate,
    ConsentUpdate,
)
from supabase import Client

router = APIRouter(prefix="/clinical", tags=["Clinical"])


# ============================================================
# VITAL SIGNS
# ============================================================
@router.get("/vitals/{patient_id}")
async def get_vitals(
    patient_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    result = (
        db.table("vital_signs")
        .select("*")
        .eq("patient_id", patient_id)
        .order("recorded_at", desc=True)
        .execute()
    )
    return {"data": result.data}


@router.post("/vitals")
async def create_vitals(
    data: VitalSignsCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    vitals_data = data.model_dump(exclude_none=True)
    vitals_data["recorded_by"] = user["id"]
    result = db.table("vital_signs").insert(vitals_data).execute()
    return result.data[0] if result.data else {}


# ============================================================
# CASE HISTORY
# ============================================================
@router.get("/case-history/{patient_id}")
async def get_case_history(
    patient_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    result = (
        db.table("case_histories")
        .select("*")
        .eq("patient_id", patient_id)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    return result.data[0] if result.data else None


@router.post("/case-history")
async def create_case_history(
    data: CaseHistoryCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    history_data = data.model_dump(exclude_none=True)
    history_data["created_by"] = user["id"]
    result = db.table("case_histories").insert(history_data).execute()
    return result.data[0] if result.data else {}


@router.patch("/case-history/{history_id}")
async def update_case_history(
    history_id: str,
    data: CaseHistoryUpdate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    update_data = data.model_dump(exclude_none=True)
    result = (
        db.table("case_histories")
        .update(update_data)
        .eq("id", history_id)
        .execute()
    )
    return result.data[0] if result.data else {}


# ============================================================
# CLINICAL EXAMINATION
# ============================================================
@router.get("/clinical-exam/{patient_id}")
async def get_clinical_exam(
    patient_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    result = (
        db.table("clinical_examinations")
        .select("*")
        .eq("patient_id", patient_id)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    return result.data[0] if result.data else None


@router.post("/clinical-exam")
async def create_clinical_exam(
    data: ClinicalExamCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    exam_data = data.model_dump(exclude_none=True)
    exam_data["created_by"] = user["id"]
    result = db.table("clinical_examinations").insert(exam_data).execute()
    return result.data[0] if result.data else {}


@router.patch("/clinical-exam/{exam_id}")
async def update_clinical_exam(
    exam_id: str,
    data: ClinicalExamUpdate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    update_data = data.model_dump(exclude_none=True)
    result = (
        db.table("clinical_examinations")
        .update(update_data)
        .eq("id", exam_id)
        .execute()
    )
    return result.data[0] if result.data else {}


# ============================================================
# DIAGNOSIS
# ============================================================
@router.get("/diagnosis/{patient_id}")
async def get_diagnosis(
    patient_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    result = (
        db.table("diagnoses")
        .select("*")
        .eq("patient_id", patient_id)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    if not result.data:
        return None

    diagnosis = result.data[0]
    # Fetch entries
    entries = (
        db.table("diagnosis_entries")
        .select("*")
        .eq("diagnosis_id", diagnosis["id"])
        .order("sort_order")
        .execute()
    )
    diagnosis["entries"] = entries.data
    return diagnosis


@router.post("/diagnosis")
async def create_diagnosis(
    data: DiagnosisCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    diagnosis_data = {
        "patient_id": data.patient_id,
        "final_diagnosis": data.final_diagnosis,
        "status": data.status,
        "created_by": user["id"],
    }
    result = db.table("diagnoses").insert(diagnosis_data).execute()
    diagnosis = result.data[0]

    # Insert entries
    if data.entries:
        entries = [
            {**e.model_dump(), "diagnosis_id": diagnosis["id"]} for e in data.entries
        ]
        db.table("diagnosis_entries").insert(entries).execute()

    return diagnosis


@router.patch("/diagnosis/{diagnosis_id}")
async def update_diagnosis(
    diagnosis_id: str,
    data: DiagnosisUpdate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    update_data = {}
    if data.final_diagnosis is not None:
        update_data["final_diagnosis"] = data.final_diagnosis
    if data.status is not None:
        update_data["status"] = data.status

    if update_data:
        db.table("diagnoses").update(update_data).eq("id", diagnosis_id).execute()

    # Replace entries if provided
    if data.entries is not None:
        db.table("diagnosis_entries").delete().eq("diagnosis_id", diagnosis_id).execute()
        if data.entries:
            entries = [
                {**e.model_dump(), "diagnosis_id": diagnosis_id} for e in data.entries
            ]
            db.table("diagnosis_entries").insert(entries).execute()

    return {"message": "Diagnosis updated"}


# ============================================================
# TREATMENT PLAN
# ============================================================
@router.get("/treatment-plan/{patient_id}")
async def get_treatment_plan(
    patient_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    result = (
        db.table("treatment_plans")
        .select("*")
        .eq("patient_id", patient_id)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    if not result.data:
        return None

    plan = result.data[0]
    steps = (
        db.table("treatment_steps")
        .select("*")
        .eq("treatment_plan_id", plan["id"])
        .order("step_order")
        .execute()
    )
    plan["steps"] = steps.data
    return plan


@router.post("/treatment-plan")
async def create_treatment_plan(
    data: TreatmentPlanCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    total_cost = sum(s.estimated_cost for s in data.steps) if data.steps else 0
    plan_data = {
        "patient_id": data.patient_id,
        "notes": data.notes,
        "total_estimated_cost": total_cost,
        "status": data.status,
        "created_by": user["id"],
    }
    result = db.table("treatment_plans").insert(plan_data).execute()
    plan = result.data[0]

    if data.steps:
        steps = [
            {**s.model_dump(), "treatment_plan_id": plan["id"]} for s in data.steps
        ]
        db.table("treatment_steps").insert(steps).execute()

    return plan


@router.patch("/treatment-plan/{plan_id}")
async def update_treatment_plan(
    plan_id: str,
    data: TreatmentPlanUpdate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    update_data = {}
    if data.notes is not None:
        update_data["notes"] = data.notes
    if data.status is not None:
        update_data["status"] = data.status

    if data.steps is not None:
        total_cost = sum(s.estimated_cost for s in data.steps)
        update_data["total_estimated_cost"] = total_cost

        db.table("treatment_steps").delete().eq("treatment_plan_id", plan_id).execute()
        if data.steps:
            steps = [
                {**s.model_dump(), "treatment_plan_id": plan_id} for s in data.steps
            ]
            db.table("treatment_steps").insert(steps).execute()

    if update_data:
        db.table("treatment_plans").update(update_data).eq("id", plan_id).execute()

    return {"message": "Treatment plan updated"}


# ============================================================
# PRESCRIPTION
# ============================================================
@router.get("/prescriptions/{patient_id}")
async def get_prescriptions(
    patient_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    result = (
        db.table("prescriptions")
        .select("*")
        .eq("patient_id", patient_id)
        .order("created_at", desc=True)
        .execute()
    )
    prescriptions = result.data
    for rx in prescriptions:
        drugs = (
            db.table("prescription_drugs")
            .select("*")
            .eq("prescription_id", rx["id"])
            .execute()
        )
        rx["drugs"] = drugs.data
    return {"data": prescriptions}


@router.post("/prescriptions")
async def create_prescription(
    data: PrescriptionCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    rx_data = {
        "patient_id": data.patient_id,
        "notes": data.notes,
        "created_by": user["id"],
    }
    result = db.table("prescriptions").insert(rx_data).execute()
    rx = result.data[0]

    if data.drugs:
        drugs = [
            {**d.model_dump(), "prescription_id": rx["id"]} for d in data.drugs
        ]
        db.table("prescription_drugs").insert(drugs).execute()

    return rx


# ============================================================
# CONSENTS
# ============================================================
@router.get("/consents/{patient_id}")
async def get_consents(
    patient_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    result = (
        db.table("consents")
        .select("*")
        .eq("patient_id", patient_id)
        .order("created_at", desc=True)
        .execute()
    )
    return {"data": result.data}


@router.post("/consents")
async def create_consent(
    data: ConsentCreate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    consent_data = data.model_dump(exclude_none=True)
    if "signed_date" in consent_data and consent_data["signed_date"]:
        consent_data["signed_date"] = consent_data["signed_date"].isoformat()
    result = db.table("consents").insert(consent_data).execute()
    return result.data[0] if result.data else {}


@router.patch("/consents/{consent_id}")
async def update_consent(
    consent_id: str,
    data: ConsentUpdate,
    user=Depends(require_staff()),
    db: Client = Depends(get_supabase),
):
    update_data = data.model_dump(exclude_none=True)
    if "signed_date" in update_data and update_data["signed_date"]:
        update_data["signed_date"] = update_data["signed_date"].isoformat()
    result = (
        db.table("consents").update(update_data).eq("id", consent_id).execute()
    )
    return result.data[0] if result.data else {}
