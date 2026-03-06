from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.core.supabase import get_supabase
from supabase import Client

security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Client = Depends(get_supabase),
):
    """Validate the JWT token from Supabase Auth and return user data."""
    token = credentials.credentials
    try:
        user_response = db.auth.get_user(token)
        if not user_response or not user_response.user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired token",
            )
        user = user_response.user

        # Fetch profile from profiles table
        profile = (
            db.table("profiles").select("*").eq("id", str(user.id)).single().execute()
        )
        if not profile.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="User profile not found"
            )

        return {
            "id": str(user.id),
            "email": user.email,
            **profile.data,
            "token": token,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Authentication failed: {str(e)}",
        )


def require_role(*roles: str):
    """Dependency that checks if the current user has one of the required roles."""

    async def role_checker(user=Depends(get_current_user)):
        if user.get("role") not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Requires one of roles: {', '.join(roles)}",
            )
        return user

    return role_checker


def require_staff():
    """Dependency that checks if the current user is any staff member (not patient)."""

    async def staff_checker(user=Depends(get_current_user)):
        if user.get("role") == "patient":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Staff access required",
            )
        return user

    return staff_checker
