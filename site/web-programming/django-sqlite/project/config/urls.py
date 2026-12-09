from django.urls import include, path

urlpatterns = [path('activity/', include('activities.urls'))]
