from django.urls import path
from .views import activity, board, saved
urlpatterns = [path('saved/', saved, name='saved'), path('', activity, name='activity'), path('board/', board, name='board')]
