from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from app.core.supabase import get_supabase
from app.core.auth import get_current_user
from supabase import Client
import uuid

router = APIRouter(prefix="/files", tags=["File Uploads"])


@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    category: str = "general",
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Upload a file to Supabase Storage."""
    # Validate file type
    allowed_types = [
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/jpg",
        "application/dicom",
    ]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type {file.content_type} not allowed. Allowed: PDF, JPEG, PNG, DICOM",
        )

    # Max 10MB
    file_bytes = await file.read()
    if len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File size exceeds 10MB limit",
        )

    try:
        # Upload to Supabase Storage
        file_ext = file.filename.rsplit(".", 1)[-1] if file.filename else "bin"
        file_id = str(uuid.uuid4())
        storage_path = f"{user['id']}/{file_id}.{file_ext}"
        bucket = "reports" if category == "report" else "uploads"

        db.storage.from_(bucket).upload(
            storage_path, file_bytes, {"content-type": file.content_type}
        )

        # Get public URL
        file_url = db.storage.from_(bucket).get_public_url(storage_path)

        # Store metadata in database
        file_record = {
            "patient_id": user["id"],
            "file_name": file.filename,
            "file_size": len(file_bytes),
            "file_type": file.content_type,
            "file_url": file_url,
            "category": category,
            "status": "uploaded",
        }
        result = db.table("file_uploads").insert(file_record).execute()

        return {
            "id": result.data[0]["id"] if result.data else file_id,
            "file_url": file_url,
            "file_name": file.filename,
            "message": "File uploaded successfully",
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"File upload failed: {str(e)}",
        )


@router.get("/")
async def list_files(
    category: str = None,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """List uploaded files for the current user."""
    query = db.table("file_uploads").select("*")

    if user["role"] == "patient":
        query = query.eq("patient_id", user["id"])

    if category:
        query = query.eq("category", category)

    result = query.order("uploaded_at", desc=True).execute()
    return {"data": result.data}


@router.delete("/{file_id}")
async def delete_file(
    file_id: str,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Delete a file."""
    # Get file record
    file_record = (
        db.table("file_uploads").select("*").eq("id", file_id).single().execute()
    )
    if not file_record.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="File not found"
        )

    # Only owner or staff can delete
    if user["role"] == "patient" and file_record.data["patient_id"] != user["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only delete your own files",
        )

    try:
        # Delete from storage
        file_url = file_record.data["file_url"]
        # Extract path from URL
        path_parts = file_url.split("/storage/v1/object/public/")
        if len(path_parts) > 1:
            bucket_and_path = path_parts[1]
            bucket = bucket_and_path.split("/")[0]
            storage_path = "/".join(bucket_and_path.split("/")[1:])
            db.storage.from_(bucket).remove([storage_path])

        # Delete from database
        db.table("file_uploads").delete().eq("id", file_id).execute()
        return {"message": "File deleted successfully"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"File deletion failed: {str(e)}",
        )
