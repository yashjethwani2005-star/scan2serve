from django.conf import settings
from django.db import models


class UserProfile(models.Model):
    ADMIN, KITCHEN = 'admin', 'kitchen'
    ROLES = [(ADMIN, 'Restaurant Admin'), (KITCHEN, 'Kitchen Staff')]
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='profile')
    restaurant = models.ForeignKey('restaurants.Restaurant', on_delete=models.CASCADE, related_name='staff')
    role = models.CharField(max_length=10, choices=ROLES)

    def __str__(self):
        return f'{self.user} ({self.role})'
