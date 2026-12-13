import secrets
from django.db import models


def new_token():
    return secrets.token_urlsafe(24)


class RestaurantTable(models.Model):
    restaurant = models.ForeignKey('restaurants.Restaurant', on_delete=models.CASCADE, related_name='tables')
    number = models.PositiveIntegerField()
    token = models.CharField(max_length=64, unique=True, default=new_token, editable=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['number']
        constraints = [models.UniqueConstraint(fields=['restaurant', 'number'], name='uniq_table_number')]

    @property
    def label(self):
        return f'Table {self.number:02d}'

    def regenerate_token(self):
        self.token = new_token()
        self.save(update_fields=['token'])

    def __str__(self):
        return f'{self.restaurant.name} - {self.label}'
