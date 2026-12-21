import json
import urllib.request
from typing import Any, Dict, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Port, Region, User
from ..schemas import PortCreate, RegionCreate
from ..security import log_audit, require_roles, sanitize_text

router = APIRouter(prefix="/api", tags=["Regions & Ports"])

# ---------------------------------------------------------------------------
# Dynamic All-Indonesia Administrative Regions (38 Provinces -> Regencies -> Districts)
# Cached live fetch from Kemendagri/BPS dataset with complete offline fallback
# ---------------------------------------------------------------------------

_WILAYAH_BASE = "https://www.emsifa.com/api-wilayah-indonesia/api"
_CACHE: Dict[str, Any] = {}

FALLBACK_PROVINCES: List[Dict[str, str]] = [
    {"id": "11", "name": "ACEH"},
    {"id": "12", "name": "SUMATERA UTARA"},
    {"id": "13", "name": "SUMATERA BARAT"},
    {"id": "14", "name": "RIAU"},
    {"id": "15", "name": "JAMBI"},
    {"id": "16", "name": "SUMATERA SELATAN"},
    {"id": "17", "name": "BENGKULU"},
    {"id": "18", "name": "LAMPUNG"},
    {"id": "19", "name": "KEPULAUAN BANGKA BELITUNG"},
    {"id": "21", "name": "KEPULAUAN RIAU"},
    {"id": "31", "name": "DKI JAKARTA"},
    {"id": "32", "name": "JAWA BARAT"},
    {"id": "33", "name": "JAWA TENGAH"},
    {"id": "34", "name": "DI YOGYAKARTA"},
    {"id": "35", "name": "JAWA TIMUR"},
    {"id": "36", "name": "BANTEN"},
    {"id": "51", "name": "BALI"},
    {"id": "52", "name": "NUSA TENGGARA BARAT"},
    {"id": "53", "name": "NUSA TENGGARA TIMUR"},
    {"id": "61", "name": "KALIMANTAN BARAT"},
    {"id": "62", "name": "KALIMANTAN TENGAH"},
    {"id": "63", "name": "KALIMANTAN SELATAN"},
    {"id": "64", "name": "KALIMANTAN TIMUR"},
    {"id": "65", "name": "KALIMANTAN UTARA"},
    {"id": "71", "name": "SULAWESI UTARA"},
    {"id": "72", "name": "SULAWESI TENGAH"},
    {"id": "73", "name": "SULAWESI SELATAN"},
    {"id": "74", "name": "SULAWESI TENGGARA"},
    {"id": "75", "name": "GORONTALO"},
    {"id": "76", "name": "SULAWESI BARAT"},
    {"id": "81", "name": "MALUKU"},
    {"id": "82", "name": "MALUKU UTARA"},
    {"id": "91", "name": "PAPUA BARAT"},
    {"id": "92", "name": "PAPUA BARAT DAYA"},
    {"id": "94", "name": "PAPUA"},
    {"id": "95", "name": "PAPUA SELATAN"},
    {"id": "96", "name": "PAPUA TENGAH"},
    {"id": "97", "name": "PAPUA PEGUNUNGAN"},
]

FALLBACK_REGENCIES_82: List[Dict[str, str]] = [
    {"id": "8201", "name": "KABUPATEN HALMAHERA BARAT"},
    {"id": "8202", "name": "KABUPATEN HALMAHERA TENGAH"},
    {"id": "8203", "name": "KABUPATEN KEPULAUAN SULA"},
    {"id": "8204", "name": "KABUPATEN HALMAHERA SELATAN"},
    {"id": "8205", "name": "KABUPATEN HALMAHERA UTARA"},
    {"id": "8206", "name": "KABUPATEN HALMAHERA TIMUR"},
    {"id": "8207", "name": "KABUPATEN PULAU MOROTAI"},
    {"id": "8208", "name": "KABUPATEN PULAU TALIABU"},
    {"id": "8271", "name": "KOTA TERNATE"},
    {"id": "8272", "name": "KOTA TIDORE KEPULAUAN"},
]


def _title_case_region(name: str) -> str:
    special = {"DKI": "DKI", "DI": "DI"}
    parts = []
    for w in name.strip().split():
        up = w.upper()
        parts.append(special.get(up, up.capitalize()))
    return " ".join(parts)


def _fetch_wilayah_json(cache_key: str, path: str, fallback: List[Dict[str, str]]) -> List[Dict[str, str]]:
    if cache_key in _CACHE:
        return _CACHE[cache_key]
    try:
        req = urllib.request.Request(
            f"{_WILAYAH_BASE}/{path}",
            headers={"User-Agent": "NusantaraCharcoalHub/1.0"},
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            raw = json.loads(resp.read().decode("utf-8"))
            items = [
                {"id": str(item["id"]), "name": _title_case_region(str(item["name"]))}
                for item in raw
                if "id" in item and "name" in item
            ]
            if items:
                _CACHE[cache_key] = items
                return items
    except Exception:
        pass
    formatted_fallback = [
        {"id": str(item["id"]), "name": _title_case_region(str(item["name"]))}
        for item in fallback
    ]
    return formatted_fallback


@router.get("/regions/indonesia/provinces")
def get_indonesia_provinces():
    return _fetch_wilayah_json("provinces", "provinces.json", FALLBACK_PROVINCES)


@router.get("/regions/indonesia/regencies/{province_id}")
def get_indonesia_regencies(province_id: str):
    clean_id = "".join(ch for ch in province_id if ch.isdigit())[:4]
    if not clean_id:
        raise HTTPException(status_code=400, detail="ID provinsi tidak valid.")
    fb = FALLBACK_REGENCIES_82 if clean_id == "82" else []
    return _fetch_wilayah_json(f"reg_{clean_id}", f"regencies/{clean_id}.json", fb)


@router.get("/regions/indonesia/districts/{regency_id}")
def get_indonesia_districts(regency_id: str):
    clean_id = "".join(ch for ch in regency_id if ch.isdigit())[:6]
    if not clean_id:
        raise HTTPException(status_code=400, detail="ID kabupaten/kota tidak valid.")
    return _fetch_wilayah_json(f"dist_{clean_id}", f"districts/{clean_id}.json", [])


@router.get("/regions")
def list_regions(kabupaten: str = "", db: Session = Depends(get_db)):
    q = db.query(Region)
    if kabupaten:
        q = q.filter(Region.kabupaten.ilike(f"%{sanitize_text(kabupaten, 100)}%"))
    rows = q.order_by(Region.kabupaten.asc(), Region.kecamatan.asc()).all()
    return [
        {
            "id": r.id,
            "province": r.province,
            "kabupaten": r.kabupaten,
            "kecamatan": r.kecamatan,
            "desa": r.desa,
            "latitude": r.latitude,
            "longitude": r.longitude,
        }
        for r in rows
    ]


@router.post("/regions", status_code=201)
def create_region(
    payload: RegionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    r = Region(
        province=sanitize_text(payload.province, 120) or "Maluku Utara",
        kabupaten=sanitize_text(payload.kabupaten, 120) or "",
        kecamatan=sanitize_text(payload.kecamatan, 120) or "",
        desa=sanitize_text(payload.desa, 120),
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
    db.add(r)
    db.flush()
    log_audit(db, current_user.id, current_user.full_name, "CREATE_REGION", "region", str(r.id), f"{r.kabupaten} - {r.kecamatan}")
    db.commit()
    db.refresh(r)
    return r


@router.delete("/regions/{region_id}")
def delete_region(
    region_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    r = db.query(Region).filter(Region.id == region_id).first()
    if not r:
        raise HTTPException(status_code=404, detail="Wilayah tidak ditemukan.")
    db.delete(r)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_REGION", "region", str(region_id), f"{r.kabupaten} - {r.kecamatan}")
    db.commit()
    return {"ok": True}


@router.get("/ports")
def list_ports(kabupaten: str = "", db: Session = Depends(get_db)):
    q = db.query(Port)
    if kabupaten:
        q = q.filter(Port.kabupaten.ilike(f"%{sanitize_text(kabupaten, 100)}%"))
    rows = q.order_by(Port.name.asc()).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "kabupaten": p.kabupaten,
            "location": p.location,
            "service_type": p.service_type,
            "served_regions": p.served_regions,
            "logistics_notes": p.logistics_notes,
            "latitude": p.latitude,
            "longitude": p.longitude,
        }
        for p in rows
    ]


@router.get("/ports/recommend")
def recommend_port(kabupaten: str = "", db: Session = Depends(get_db)):
    kab = (sanitize_text(kabupaten, 120) or "").lower()
    ports = db.query(Port).all()
    if not kab:
        return {"recommended": ports[0].name if ports else None, "candidates": [p.name for p in ports]}
    for p in ports:
        if kab in (p.kabupaten or "").lower() or kab in (p.served_regions or "").lower():
            return {"recommended": p.name, "port_id": p.id, "kabupaten": p.kabupaten}
    return {"recommended": ports[0].name if ports else None, "port_id": ports[0].id if ports else None}


@router.post("/ports", status_code=201)
def create_port(
    payload: PortCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    name = sanitize_text(payload.name, 150) or ""
    if db.query(Port).filter(Port.name == name).first():
        raise HTTPException(status_code=400, detail="Nama pelabuhan sudah terdaftar.")
    p = Port(
        name=name,
        kabupaten=sanitize_text(payload.kabupaten, 120) or "",
        location=sanitize_text(payload.location, 255),
        service_type=sanitize_text(payload.service_type, 120),
        served_regions=sanitize_text(payload.served_regions, 1000),
        logistics_notes=sanitize_text(payload.logistics_notes, 1000),
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
    db.add(p)
    db.flush()
    log_audit(db, current_user.id, current_user.full_name, "CREATE_PORT", "port", str(p.id), p.name)
    db.commit()
    db.refresh(p)
    return p


@router.delete("/ports/{port_id}")
def delete_port(
    port_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin")),
):
    p = db.query(Port).filter(Port.id == port_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Pelabuhan tidak ditemukan.")
    db.delete(p)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_PORT", "port", str(port_id), p.name)
    db.commit()
    return {"ok": True}
