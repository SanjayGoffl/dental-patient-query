from fastapi import APIRouter, Depends, HTTPException, status
from app.core.supabase import get_supabase, get_supabase_admin
from app.models.schemas import LoginRequest, RegisterRequest, ProfileUpdate
from app.core.auth import get_current_user
from supabase import Client

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login")
async def login(data: LoginRequest, db: Client = Depends(get_supabase)):
    """Login with email and password."""
    try:
        response = db.auth.sign_in_with_password(
            {"email": data.email, "password": data.password}
        )
        user = response.user
        session = response.session

        # Fetch profile
        profile = (
            db.table("profiles").select("*").eq("id", str(user.id)).single().execute()
        )

        # If role is specified and doesn't match, reject (for staff portal)
        if data.role and profile.data and profile.data.get("role") != data.role:
            if data.role != "patient" and profile.data.get("role") == "patient":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Patient accounts cannot access staff portal",
                )

        return {
            "access_token": session.access_token,
            "refresh_token": session.refresh_token,
            "user": {
                "id": str(user.id),
                "email": user.email,
                **(profile.data or {}),
            },
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Login failed: {str(e)}",
        )


@router.post("/register")
async def register(data: RegisterRequest, db: Client = Depends(get_supabase)):
    """Register a new patient account."""
    try:
        response = db.auth.sign_up(
            {
                "email": data.email,
                "password": data.password,
                "options": {
                    "data": {
                        "name": data.name,
                        "role": data.role,
                    }
                },
            }
        )
        user = response.user
        session = response.session

        return {
            "access_token": session.access_token if session else None,
            "user": {
                "id": str(user.id),
                "email": user.email,
                "name": data.name,
                "role": data.role,
            },
            "message": "Registration successful",
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Registration failed: {str(e)}",
        )


@router.post("/logout")
async def logout(db: Client = Depends(get_supabase)):
    """Logout the current user."""
    try:
        db.auth.sign_out()
        return {"message": "Logged out successfully"}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Logout failed: {str(e)}",
        )


@router.get("/me")
async def get_me(user=Depends(get_current_user)):
    """Get current user profile."""
    return user


@router.patch("/profile")
async def update_profile(
    data: ProfileUpdate,
    user=Depends(get_current_user),
    db: Client = Depends(get_supabase),
):
    """Update current user's profile."""
    try:
        update_data = data.model_dump(exclude_none=True)
        if not update_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update"
            )

        result = (
            db.table("profiles")
            .update(update_data)
            .eq("id", user["id"])
            .execute()
        )
        return result.data[0] if result.data else {}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Profile update failed: {str(e)}",
        )
