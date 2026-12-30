from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render

from .models import Category, Project, Technology


def filter_projects(projects, category_slug="", technology="", ai_only=False):
    if category_slug:
        projects = projects.filter(category__slug=category_slug)
    if technology:
        projects = projects.filter(technologies__name__icontains=technology).distinct()
    if ai_only:
        projects = projects.filter(is_ai_project=True)
    return projects


def project_list(request):
    category_slug = request.GET.get("category", "")
    technology = request.GET.get("technology", "")
    ai_only = request.GET.get("ai_only") == "true"
    projects = filter_projects(Project.objects.select_related("category"), category_slug, technology, ai_only)
    filter_params = request.GET.copy()
    filter_params.pop("view", None)
    filter_query = filter_params.urlencode()

    return render(request, "projects/project_list.html", {
        "projects": projects,
        "categories": Category.objects.all(),
        "technologies": Technology.objects.all(),
        "current_category": category_slug,
        "current_technology": technology,
        "ai_only": ai_only,
        "list_view": request.GET.get("view") == "list",
        "filter_query": f"{filter_query}&" if filter_query else "",
    })


def project_detail(request, slug):
    projects = Project.objects.select_related("category").prefetch_related("technologies")
    project = get_object_or_404(projects, slug=slug)
    related_projects = projects.filter(category_id=project.category_id).exclude(pk=project.pk)[:3]
    return render(request, "projects/project_detail.html", {
        "project": project,
        "related_projects": related_projects,
    })


def api_projects(request):
    projects = filter_projects(
        Project.objects.select_related("category").prefetch_related("technologies"),
        request.GET.get("category", ""),
        ai_only=request.GET.get("ai_only") == "true",
    )
    return JsonResponse({"projects": [
        {
            "id": project.id,
            "title": project.title,
            "description": project.short_description,
            "image": project.image.url if project.image else "",
            "technologies": [tech.name for tech in project.technologies.all()],
            "category": {"name": project.category.name, "color": project.category.color},
            "github_url": project.github_url,
            "live_url": project.live_url,
            "demo_url": project.demo_url,
            "detail_url": project.get_absolute_url(),
            "is_ai_project": project.is_ai_project,
            "complexity_level": project.complexity_level,
        }
        for project in projects
    ]})
