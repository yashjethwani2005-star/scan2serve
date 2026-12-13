from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from .permissions import IsStaff, profile_of


class ProfileView(APIView):
    permission_classes = [IsStaff]

    def get(self, request):
        p = profile_of(request)
        return Response({'username': request.user.username, 'role': p.role,
                         'restaurant': {'name': p.restaurant.name, 'slug': p.restaurant.slug}})


class LoginView(TokenObtainPairView):
    """JWT login, limited to 10 attempts per minute per IP to slow password guessing."""
    throttle_scope = 'login'
    throttle_classes = [ScopedRateThrottle]


class LogoutView(APIView):
    """Blacklists the refresh token so it cannot be used again. Always answers 204."""
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        raw = request.data.get('refresh') if hasattr(request.data, 'get') else None
        if raw:
            try:
                RefreshToken(raw).blacklist()
            except TokenError:
                pass
        return Response(status=204)
