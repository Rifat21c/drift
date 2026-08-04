from decimal import Decimal

from django.core.management.base import BaseCommand

from shop.models import Product


def photo(name: str) -> str:
    return f"/photos/{name}.jpg"


PRODUCTS = [
    {
        "id": "signal-oversized-tee",
        "name": "Signal Oversized Tee",
        "category": "T-Shirts",
        "drop": "Tokyo Static Drop",
        "price": "68",
        "compare_at": "88",
        "rating": "4.9",
        "reviews": 146,
        "tags": ["oversized", "anime drop", "cotton 260gsm"],
        "sizes": ["XS", "S", "M", "L", "XL", "XXL"],
        "colors": [
            {"name": "Ink", "value": "#090907"},
            {"name": "Porcelain", "value": "#F6F3EA"},
            {"name": "Volt", "value": "#E9FF5B"},
        ],
        "image": photo("signal-tee"),
        "gallery": [photo("signal-tee"), photo("street-model"), photo("street-detail")],
        "description": "Heavyweight cotton jersey with a dropped shoulder, wide body, and screen-printed signal artwork built for layered fits.",
        "stock": 18,
        "is_new": True,
        "is_sale": True,
    },
    {
        "id": "night-runner-hoodie",
        "name": "Night Runner Hoodie",
        "category": "Hoodies",
        "drop": "After Hours Capsule",
        "price": "124",
        "rating": "4.8",
        "reviews": 98,
        "tags": ["fleece", "boxy", "reflective"],
        "sizes": ["S", "M", "L", "XL"],
        "colors": [
            {"name": "Carbon", "value": "#1C1A17"},
            {"name": "Teal Smoke", "value": "#2CB7A6"},
            {"name": "Steel", "value": "#AEB6BA"},
        ],
        "image": photo("hoodie"),
        "gallery": [photo("hoodie"), photo("hoodie-editorial"), photo("varsity")],
        "description": "Dense brushed fleece hoodie with reflective seam tape, a cropped hem, and a structured hood that holds shape.",
        "stock": 9,
        "is_new": True,
    },
    {
        "id": "drift-cargo-sweatpant",
        "name": "Drift Cargo Sweatpant",
        "category": "Sweatpants",
        "drop": "Utility Blackout",
        "price": "112",
        "compare_at": "140",
        "rating": "4.7",
        "reviews": 77,
        "tags": ["cargo", "relaxed", "loopback"],
        "sizes": ["XS", "S", "M", "L", "XL"],
        "colors": [
            {"name": "Washed Black", "value": "#25211D"},
            {"name": "Bone", "value": "#E3DFD4"},
            {"name": "Ember", "value": "#FF5A1F"},
        ],
        "image": photo("sweatpant"),
        "gallery": [photo("sweatpant"), photo("sweatpant-detail"), photo("street-model")],
        "description": "Relaxed loopback sweatpant with cargo panels, cinched ankle hardware, and a soft garment-washed surface.",
        "stock": 23,
        "is_sale": True,
    },
    {
        "id": "neon-panel-varsity",
        "name": "Neon Panel Varsity",
        "category": "Outerwear",
        "drop": "Club Exit Capsule",
        "price": "188",
        "rating": "4.9",
        "reviews": 62,
        "tags": ["varsity", "limited", "wool blend"],
        "sizes": ["S", "M", "L", "XL"],
        "colors": [
            {"name": "Ink/Volt", "value": "#E9FF5B"},
            {"name": "Ink/Teal", "value": "#2CB7A6"},
            {"name": "Ink/Steel", "value": "#AEB6BA"},
        ],
        "image": photo("varsity"),
        "gallery": [photo("varsity"), photo("street-detail"), photo("hoodie-editorial")],
        "description": "Wool-blend varsity jacket with contrast sleeves, chenille patches, and a cropped streetwear block.",
        "stock": 6,
        "is_new": True,
    },
    {
        "id": "ghost-frame-longsleeve",
        "name": "Ghost Frame Longsleeve",
        "category": "T-Shirts",
        "drop": "Frame Break Drop",
        "price": "82",
        "rating": "4.6",
        "reviews": 51,
        "tags": ["longsleeve", "screen print", "layering"],
        "sizes": ["S", "M", "L", "XL", "XXL"],
        "colors": [
            {"name": "Porcelain", "value": "#F6F3EA"},
            {"name": "Ink", "value": "#090907"},
            {"name": "Washed Grey", "value": "#77766F"},
        ],
        "image": photo("longsleeve"),
        "gallery": [photo("longsleeve"), photo("poster-tee"), photo("street-model")],
        "description": "Layering longsleeve with sleeve hits and a faded front graphic inspired by late-night arcade frames.",
        "stock": 31,
    },
    {
        "id": "mask-girl-poster-tee",
        "name": "Mask Girl Poster Tee",
        "category": "T-Shirts",
        "drop": "Anime Garage",
        "price": "72",
        "rating": "4.9",
        "reviews": 211,
        "tags": ["anime-inspired", "oversized", "poster print"],
        "sizes": ["XS", "S", "M", "L", "XL"],
        "colors": [
            {"name": "Ink", "value": "#090907"},
            {"name": "Bone", "value": "#E3DFD4"},
            {"name": "Ember", "value": "#FF5A1F"},
        ],
        "image": photo("poster-tee"),
        "gallery": [photo("poster-tee"), photo("sale-editorial"), photo("poster-editorial")],
        "description": "Poster-scale chest print with a washed hand feel, cut wide for an oversized street silhouette.",
        "stock": 12,
        "is_new": True,
    },
    {
        "id": "chrome-beanie",
        "name": "Chrome Fold Beanie",
        "category": "Accessories",
        "drop": "Cold Signal",
        "price": "42",
        "rating": "4.5",
        "reviews": 34,
        "tags": ["beanie", "rib knit", "chrome badge"],
        "sizes": ["OS"],
        "colors": [
            {"name": "Ink", "value": "#090907"},
            {"name": "Teal", "value": "#2CB7A6"},
            {"name": "Steel", "value": "#AEB6BA"},
        ],
        "image": photo("beanie"),
        "gallery": [photo("beanie"), photo("accessory"), photo("hoodie-editorial")],
        "description": "Rib knit beanie with a small chrome badge and a deep fold made for oversized hood layers.",
        "stock": 44,
    },
    {
        "id": "drop-shoulder-shirt",
        "name": "Drop Shoulder Shirt",
        "category": "Outerwear",
        "drop": "Workshop Uniform",
        "price": "96",
        "compare_at": "128",
        "rating": "4.8",
        "reviews": 85,
        "tags": ["overshirt", "boxy", "twill"],
        "sizes": ["S", "M", "L", "XL"],
        "colors": [
            {"name": "Bone", "value": "#E3DFD4"},
            {"name": "Washed Black", "value": "#25211D"},
            {"name": "Teal Stitch", "value": "#2CB7A6"},
        ],
        "image": photo("street-detail"),
        "gallery": [photo("street-detail"), photo("varsity"), photo("look-editorial")],
        "description": "Soft twill overshirt with oversized shoulders, matte snap hardware, and a clean utility shape.",
        "stock": 15,
        "is_sale": True,
    },
]

class Command(BaseCommand):
    help = "Seed the DRIFT product catalog."

    def handle(self, *args, **options):
        for index, product_data in enumerate(PRODUCTS):
            compare_at = product_data.get("compare_at")
            Product.objects.update_or_create(
                id=product_data["id"],
                defaults={
                    **product_data,
                    "price": Decimal(product_data["price"]),
                    "compare_at": Decimal(compare_at) if compare_at else None,
                    "rating": Decimal(product_data["rating"]),
                    "is_new": product_data.get("is_new", False),
                    "is_sale": product_data.get("is_sale", False),
                    "sort_order": index,
                    "active": True,
                },
            )

        self.stdout.write(self.style.SUCCESS("Seeded DRIFT product catalog."))
