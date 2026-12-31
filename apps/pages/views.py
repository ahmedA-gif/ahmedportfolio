from functools import lru_cache

from django.conf import settings
from django.contrib import messages
from django.core.cache import cache
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache
from django.shortcuts import redirect, render

from apps.core.models import Skill
from apps.projects.models import Project

from .forms import ContactForm
from .models import Service


def home_content():
    exhibits = list(Project.objects.select_related("category").prefetch_related("technologies")
                    .order_by("-featured", "-created_date")[:9])
    featured = [item for item in exhibits if item.featured][:3] or exhibits[:3]

    return {
        "featured_projects": featured,
        "exhibits": [
            {"title": item.display_title, "summary": item.short_description,
             "category": item.category.name, "url": item.get_absolute_url(), "shape": item.shape,
             "tools": [tool.name for tool in item.technologies.all()]}
            for item in exhibits
        ],
        "skills": list(Skill.objects.all()[:12]),
        "services": list(Service.objects.filter(is_active=True)[:4]),
    }


@lru_cache(maxsize=1)
def home_styles():
    # Inline only the public landing page styles to avoid render-blocking requests.
    folder = settings.BASE_DIR / "static" / "css"
    return "\n".join(
        (folder / filename).read_text(encoding="utf-8").replace("../fonts/", "/static/fonts/")
        for filename in ("cinema.css", "neural-lab.css", "motion.css", "signal.css")
    )


@lru_cache(maxsize=1)
def home_controls():
    return (settings.BASE_DIR / "static/js/neural-lab.js").read_text(encoding="utf-8")


def home(request):
    content = cache.get_or_set("portfolio:home:v3", home_content, 60)
    # This page contains public data only. Chat retrieves its CSRF token separately.
    response = render(request, "pages/home.html", {
        **content, "public_home": True,
        "home_styles": home_styles(), "home_controls": home_controls(),
    })
    if not request.GET and request.method in ("GET", "HEAD"):
        response["Vercel-CDN-Cache-Control"] = "public, s-maxage=300, stale-while-revalidate=3600"
    return response


@never_cache
def chat_token(request):
    return JsonResponse({"token": get_token(request)})


def about(request):
    skills_by_category = {}
    for skill in Skill.objects.all():
        skills_by_category.setdefault(skill.category, []).append(skill)

    return render(request, "pages/about.html", {
        "skills_by_category": skills_by_category,
        "ai_project_count": Project.objects.filter(is_ai_project=True).count(),
    })


def contact(request):
    if request.method == 'POST':
        form = ContactForm(request.POST)
        if form.is_valid():
            form.save()
            if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
                return JsonResponse({
                    'success': True,
                    'message': 'Thank you! Your message has been sent.'
                })
            else:
                messages.success(request, 'Thank you! Message sent.')
                return redirect('contact')
        else:
            if request.headers.get('X-Requested-With') == 'XMLHttpRequest':
                return JsonResponse({
                    'success': False,
                    'errors': form.errors
                })
    else:
        form = ContactForm()

    return render(request, 'pages/contact.html', {'form': form})
