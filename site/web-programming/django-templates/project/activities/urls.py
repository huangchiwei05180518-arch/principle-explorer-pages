from django.urls import path
from .views import activity, board
urlpatterns = [path('', activity, name='activity'), path('board/', board, name='board')]
