from pathlib import Path

from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, JsonResponse
from django.urls import include, path, re_path


def frontend_app(_request, _path: str = ""):
    index_path = Path(settings.PROJECT_ROOT) / "dist" / "index.html"
    if not index_path.exists():
        return JsonResponse(
            {"detail": "Frontend build not found. Run npm run build before starting Django."},
            status=503,
        )

    return FileResponse(index_path.open("rb"), content_type="text/html")


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("shop.urls")),
    re_path(r"^(?!api/|admin/).*$", frontend_app),
]
