from django.urls import path
from .views import activity

urlpatterns = [path('', activity, name='activity')]
