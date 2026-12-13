from rest_framework.permissions import BasePermission, SAFE_METHODS


def profile_of(request):
    u = request.user
    return getattr(u, 'profile', None) if u and u.is_authenticated else None


class IsStaff(BasePermission):
    """Admin or kitchen staff with a profile."""
    def has_permission(self, request, view):
        return profile_of(request) is not None


class IsRestaurantAdmin(BasePermission):
    def has_permission(self, request, view):
        p = profile_of(request)
        return p is not None and p.role == 'admin'


class PublicReadAdminWrite(BasePermission):
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        p = profile_of(request)
        return p is not None and p.role == 'admin'
