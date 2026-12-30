from django.core.cache import cache

from .models import Profile, SocialLink
from .portfolio import PORTFOLIO_EXPERIENCE


def global_context(request):
    """Public portfolio information shared across the site."""
    page = getattr(request.resolver_match, "url_name", None)
    return {
        "site_profile": Profile.objects.first() if page in {"about", "contact"} else None,
        "social_links": cache.get_or_set(
            "portfolio:social-links:v1",
            lambda: list(SocialLink.objects.filter(is_active=True)),
            60,
        ),
        "portfolio_experience": PORTFOLIO_EXPERIENCE,
    }
