import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from app.dependencies import require_admin

router = APIRouter(prefix="/geo", tags=["geo"])

NOMINATIM_URL = "https://nominatim.openstreetmap.org"
HEADERS = {
    "User-Agent": "OrigimilkAdmin/1.0 (Seraya Murni; admin@origimilk.local)",
    "Accept-Language": "id",
}


@router.get("/geocode")
async def geocode_address(
    q: str = Query(min_length=3),
    _: object = Depends(require_admin),
):
    """Geocoding gratis via OpenStreetMap Nominatim."""
    params = {"q": q, "format": "json", "limit": 5, "countrycodes": "id"}
    async with httpx.AsyncClient(timeout=15.0, headers=HEADERS) as client:
        res = await client.get(f"{NOMINATIM_URL}/search", params=params)
        if res.status_code != 200:
            raise HTTPException(status_code=502, detail="Layanan geocoding tidak tersedia")
        data = res.json()

    return [
        {
            "display_name": item.get("display_name"),
            "latitude": float(item["lat"]),
            "longitude": float(item["lon"]),
            "gmaps_link": f"https://www.google.com/maps?q={item['lat']},{item['lon']}",
        }
        for item in data
    ]


@router.get("/reverse")
async def reverse_geocode(
    lat: float = Query(ge=-90, le=90),
    lon: float = Query(ge=-180, le=180),
    _: object = Depends(require_admin),
):
    """Reverse geocoding: koordinat → alamat."""
    params = {"lat": lat, "lon": lon, "format": "json"}
    async with httpx.AsyncClient(timeout=15.0, headers=HEADERS) as client:
        res = await client.get(f"{NOMINATIM_URL}/reverse", params=params)
        if res.status_code != 200:
            raise HTTPException(status_code=502, detail="Layanan geocoding tidak tersedia")
        data = res.json()

    return {
        "display_name": data.get("display_name"),
        "latitude": lat,
        "longitude": lon,
        "gmaps_link": f"https://www.google.com/maps?q={lat},{lon}",
    }
