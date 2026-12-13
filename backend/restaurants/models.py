from decimal import Decimal
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Restaurant(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    address = models.CharField(max_length=255, blank=True)
    opening_hours = models.CharField(max_length=120, blank=True)
    intro = models.TextField(blank=True)
    tax_percent = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('5.00'),
                                      validators=[MinValueValidator(0), MaxValueValidator(100)])

    def __str__(self):
        return self.name
