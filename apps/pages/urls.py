from .modeling import modeling
from django.urls import path

from . import views
from .portfolio_chat import portfolio_chat


urlpatterns = [
    path("modeling/", modeling, name="modeling"),
    path("modeling/<slug:slug>/", modeling, name="modeling_detail"),
    path("", views.home, name="home"),
    path("about/", views.about, name="about"),
    path("contact/", views.contact, name="contact"),
    path("api/chat-token/", views.chat_token, name="chat_token"),
    path("api/portfolio-chat/", portfolio_chat, name="portfolio_chat"),
]
