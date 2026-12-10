"""Analytics aggregation service for the Bengaluru Ola Ride Bookings dataset."""
from collections import Counter, defaultdict
from functools import lru_cache
import json
from pathlib import Path
from typing import Any, Optional

DATA_PATH = Path(__file__).resolve().parent / "ola_summary.json"


@lru_cache(maxsize=1)
def load_ola_cube() -> dict[str, Any]:
    """Load and cache the pre-aggregated 100,000-row Bengaluru ride cube."""
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def query_ola_analytics(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    vehicle_type: Optional[str] = None,
) -> dict[str, Any]:
    """Return aggregated metrics for the requested date window and vehicle filter."""
    cube = load_ola_cube()
    all_days = list(cube["daily"].values())
    if not all_days:
        return {"kpis": {}, "daily": [], "vehicles": [], "payments": [], "cancellations": {}}

    min_date = all_days[0]["date"]
    max_date = all_days[-1]["date"]
    eff_start = start_date if start_date and min_date <= start_date <= max_date else min_date
    eff_end = end_date if end_date and min_date <= end_date <= max_date else max_date
    if eff_start > eff_end:
        eff_start, eff_end = eff_end, eff_start

    selected_vehicle = vehicle_type if vehicle_type and vehicle_type != "All" else None
    filtered_days = [d for d in all_days if eff_start <= d["date"] <= eff_end]

    tot_bookings = 0
    tot_success = 0
    tot_drv_cancel = 0
    tot_cust_cancel = 0
    tot_not_found = 0
    tot_value = 0.0
    tot_distance = 0.0
    tot_dist_cnt = 0
    tot_drv_rat_sum = 0.0
    tot_drv_rat_cnt = 0
    tot_cust_rat_sum = 0.0
    tot_cust_rat_cnt = 0

    vehicle_agg: dict[str, dict[str, Any]] = defaultdict(
        lambda: {
            "total": 0,
            "success": 0,
            "value": 0.0,
            "distance": 0.0,
            "drv_rat_sum": 0.0,
            "drv_rat_cnt": 0,
            "cust_rat_sum": 0.0,
            "cust_rat_cnt": 0,
        }
    )
    payment_agg: dict[str, dict[str, Any]] = defaultdict(lambda: {"count": 0, "value": 0.0})
    drv_reasons: Counter[str] = Counter()
    cust_reasons: Counter[str] = Counter()
    daily_series = []

    for d in filtered_days:
        for v_name, v_stats in d["vehicles"].items():
            va = vehicle_agg[v_name]
            va["total"] += v_stats["total"]
            va["success"] += v_stats["success"]
            va["value"] += v_stats["value"]
            va["distance"] += v_stats["distance"]
            va["drv_rat_sum"] += v_stats["drv_rat"]
            va["drv_rat_cnt"] += v_stats["drv_cnt"]
            va["cust_rat_sum"] += v_stats["cust_rat"]
            va["cust_rat_cnt"] += v_stats["cust_cnt"]

        if selected_vehicle and selected_vehicle in d["vehicles"]:
            vs = d["vehicles"][selected_vehicle]
            day_total = vs["total"]
            day_success = vs["success"]
            day_value = vs["value"]
            day_distance = vs["distance"]
            day_unfulfilled = max(0, day_total - day_success)
            all_unfulfilled = max(1, d["driver_cancel"] + d["customer_cancel"] + d["driver_not_found"])
            day_drv_c = round(day_unfulfilled * (d["driver_cancel"] / all_unfulfilled))
            day_cust_c = round(day_unfulfilled * (d["customer_cancel"] / all_unfulfilled))
            day_dnf = max(0, day_unfulfilled - day_drv_c - day_cust_c)

            tot_bookings += day_total
            tot_success += day_success
            tot_drv_cancel += day_drv_c
            tot_cust_cancel += day_cust_c
            tot_not_found += day_dnf
            tot_value += day_value
            tot_distance += day_distance
            tot_dist_cnt += day_success
            tot_drv_rat_sum += vs["drv_rat"]
            tot_drv_rat_cnt += vs["drv_cnt"]
            tot_cust_rat_sum += vs["cust_rat"]
            tot_cust_rat_cnt += vs["cust_cnt"]
        else:
            day_total = d["total"]
            day_success = d["success"]
            day_value = d["value"]
            day_distance = d["distance"]
            tot_bookings += d["total"]
            tot_success += d["success"]
            tot_drv_cancel += d["driver_cancel"]
            tot_cust_cancel += d["customer_cancel"]
            tot_not_found += d["driver_not_found"]
            tot_value += d["value"]
            tot_distance += d["distance"]
            tot_dist_cnt += d["dist_count"]
            tot_drv_rat_sum += d["drv_rat_sum"]
            tot_drv_rat_cnt += d["drv_rat_cnt"]
            tot_cust_rat_sum += d["cust_rat_sum"]
            tot_cust_rat_cnt += d["cust_rat_cnt"]

        for p_name, p_stats in d["payments"].items():
            payment_agg[p_name]["count"] += p_stats["count"]
            payment_agg[p_name]["value"] += p_stats["value"]

        drv_reasons.update(d["drv_reasons"])
        cust_reasons.update(d["cust_reasons"])

        daily_series.append(
            {
                "date": d["date"],
                "total": day_total,
                "success": day_success,
                "value": round(day_value, 2),
                "distance": round(day_distance, 2),
            }
        )

    avg_fare = round(tot_value / tot_success, 2) if tot_success else 0.0
    avg_dist = round(tot_distance / tot_dist_cnt, 2) if tot_dist_cnt else 0.0
    avg_drv_rating = round(tot_drv_rat_sum / tot_drv_rat_cnt, 2) if tot_drv_rat_cnt else 0.0
    avg_cust_rating = round(tot_cust_rat_sum / tot_cust_rat_cnt, 2) if tot_cust_rat_cnt else 0.0
    completion_rate = round((tot_success / tot_bookings) * 100, 1) if tot_bookings else 0.0
    cancel_rate = round(((tot_drv_cancel + tot_cust_cancel) / tot_bookings) * 100, 1) if tot_bookings else 0.0

    vehicles_list = []
    for name in sorted(vehicle_agg.keys(), key=lambda x: vehicle_agg[x]["total"], reverse=True):
        va = vehicle_agg[name]
        v_suc = va["success"]
        v_tot = va["total"]
        vehicles_list.append(
            {
                "vehicle": name,
                "total": v_tot,
                "success": v_suc,
                "success_rate": round((v_suc / v_tot) * 100, 1) if v_tot else 0.0,
                "value": round(va["value"], 2),
                "avg_fare": round(va["value"] / v_suc, 2) if v_suc else 0.0,
                "distance": round(va["distance"], 1),
                "avg_distance": round(va["distance"] / v_suc, 2) if v_suc else 0.0,
                "driver_rating": round(va["drv_rat_sum"] / va["drv_rat_cnt"], 2) if va["drv_rat_cnt"] else 0.0,
                "customer_rating": round(va["cust_rat_sum"] / va["cust_rat_cnt"], 2) if va["cust_rat_cnt"] else 0.0,
            }
        )

    total_pay_val = sum(p["value"] for p in payment_agg.values()) or 1.0
    payments_list = [
        {
            "method": name,
            "count": stats["count"],
            "value": round(stats["value"], 2),
            "share": round((stats["value"] / total_pay_val) * 100, 1),
        }
        for name, stats in sorted(payment_agg.items(), key=lambda x: x[1]["value"], reverse=True)
    ]

    return {
        "filters": {
            "start_date": eff_start,
            "end_date": eff_end,
            "min_date": min_date,
            "max_date": max_date,
            "vehicle_type": selected_vehicle or "All",
        },
        "kpis": {
            "total_bookings": tot_bookings,
            "successful_bookings": tot_success,
            "driver_cancelled": tot_drv_cancel,
            "customer_cancelled": tot_cust_cancel,
            "driver_not_found": tot_not_found,
            "completion_rate": completion_rate,
            "cancel_rate": cancel_rate,
            "total_value": round(tot_value, 2),
            "avg_fare": avg_fare,
            "total_distance": round(tot_distance, 1),
            "avg_distance": avg_dist,
            "avg_driver_rating": avg_drv_rating,
            "avg_customer_rating": avg_cust_rating,
        },
        "daily": daily_series,
        "vehicles": vehicles_list,
        "payments": payments_list,
        "cancellations": {
            "driver_reasons": [{"reason": r, "count": c} for r, c in drv_reasons.most_common()],
            "customer_reasons": [{"reason": r, "count": c} for r, c in cust_reasons.most_common()],
        },
        "top_customers": cube["top_customers"],
        "top_pickups": cube["top_pickups"],
    }
