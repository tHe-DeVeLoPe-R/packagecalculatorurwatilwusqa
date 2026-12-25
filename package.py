def default_nights_distribution(days):
    """Compute default (Makkah leg 1, Madina, Makkah leg 2) nights for a given number of days."""
    days = int(days)
    madina = int((days / 2) - 1)
    makkah1 = int((days - madina) / 2)
    makkah2 = makkah1
    return makkah1, madina, makkah2


def compute_package_quote(
    legs_data,
    ticket,
    visa_sar,
    avg_taken,
    separate_room=False,
    separate_room_beds=0,
    package_type="shuttle",
):
    """Compute the package price and itemized breakdown without interactive I/O.

    legs_data: list of 3 dicts with keys:
      - name: str
      - normal_nights: int
      - normal_rate: int (SAR)
      - ramzan_nights: int
      - ramzan_rate: int (SAR)
    """
    ticket = int(ticket)
    visa_sar = int(visa_sar)
    visa_pkr = visa_sar * 75
    avg_taken = float(avg_taken)
    separate_room = bool(separate_room)
    separate_room_beds = int(separate_room_beds)

    if avg_taken <= 0:
        raise ValueError("Room average must be greater than 0.")
    if separate_room and separate_room_beds <= 0:
        raise ValueError("Separate room beds must be greater than 0 when private room is selected.")

    total_hotel_sar = 0
    leg_breakdowns = []

    for leg in legs_data:
        normal_nights = int(leg.get("normal_nights", 0))
        normal_rate = int(leg.get("normal_rate", 0))
        ramzan_nights = int(leg.get("ramzan_nights", 0))
        ramzan_rate = int(leg.get("ramzan_rate", 0))

        if normal_nights < 0 or ramzan_nights < 0:
            raise ValueError(f"Nights cannot be negative for {leg.get('name', 'leg')}.")
        if normal_rate < 0 or ramzan_rate < 0:
            raise ValueError(f"Rates cannot be negative for {leg.get('name', 'leg')}.")

        raw_leg_cost = (normal_rate * normal_nights) + (ramzan_rate * ramzan_nights)
        leg_cost = int(raw_leg_cost / avg_taken)

        if separate_room:
            extra_beds = 5 - separate_room_beds
            leg_cost = leg_cost + ((leg_cost * extra_beds) / separate_room_beds)

        leg_cost_int = int(leg_cost)
        total_hotel_sar += leg_cost_int
        leg_breakdowns.append(
            {
                "name": leg.get("name", ""),
                "total_nights": normal_nights + ramzan_nights,
                "normal_nights": normal_nights,
                "normal_rate": normal_rate,
                "ramzan_nights": ramzan_nights,
                "ramzan_rate": ramzan_rate,
                "cost_sar": leg_cost_int,
                "cost_pkr": leg_cost_int * 75,
            }
        )

    hotel_pkr = total_hotel_sar * 75
    subtotal_pkr = hotel_pkr + ticket + visa_pkr
    surcharge_2pct = int(subtotal_pkr * 0.02)
    service_fee = 5000
    final_rate = subtotal_pkr + surcharge_2pct + service_fee

    return {
        "package_type": package_type,
        "legs": leg_breakdowns,
        "total_nights": sum(b["total_nights"] for b in leg_breakdowns),
        "total_hotel_sar": total_hotel_sar,
        "hotel_pkr": hotel_pkr,
        "ticket_pkr": ticket,
        "visa_sar": visa_sar,
        "visa_pkr": visa_pkr,
        "subtotal_pkr": subtotal_pkr,
        "surcharge_2pct": surcharge_2pct,
        "service_fee": service_fee,
        "final_rate": final_rate,
    }


def _prompt_leg_segments(leg_name, total_nights, has_ramzan):
    """Return leg dict for CLI input, splitting normal and Ramzan Sharif nights when enabled."""
    if not has_ramzan:
        rate = int(input(f"{leg_name} rate: "))
        return {
            "name": leg_name,
            "normal_nights": total_nights,
            "normal_rate": rate,
            "ramzan_nights": 0,
            "ramzan_rate": 0,
        }

    while True:
        ramzan_nights = int(input(f"Ramzan Sharif nights in {leg_name} (0-{total_nights}): "))
        if 0 <= ramzan_nights <= total_nights:
            break
        print(f"Please enter a number between 0 and {total_nights}.")

    normal_nights = total_nights - ramzan_nights
    normal_rate = int(input(f"{leg_name} normal rate ({normal_nights} nights): ")) if normal_nights > 0 else 0
    ramzan_rate = int(input(f"{leg_name} Ramzan Sharif rate ({ramzan_nights} nights): ")) if ramzan_nights > 0 else 0
    return {
        "name": leg_name,
        "normal_nights": normal_nights,
        "normal_rate": normal_rate,
        "ramzan_nights": ramzan_nights,
        "ramzan_rate": ramzan_rate,
    }


def calculate_package(MakkahPak1, MadinaPak, MakkahPak2, ticket, visa, separate_room, separate_room_beds):
    """Prompt for hotel rates (with optional Ramzan Sharif split) and room average, then print final rate."""
    legs = [
        ("Makkah Pak (first leg)", int(MakkahPak1)),
        ("Madina Pak", int(MadinaPak)),
        ("Makkah Pak (second leg)", int(MakkahPak2)),
    ]
    has_ramzan = input("Any Ramzan Sharif nights? (yes/no): ").strip().lower() == "yes"
    legs_data = [_prompt_leg_segments(name, nights, has_ramzan) for name, nights in legs]
    avg_taken = float(input("Room average: "))

    # Note: CLI receives visa already multiplied by 75 from main.py
    quote = compute_package_quote(
        legs_data=legs_data,
        ticket=ticket,
        visa_sar=int(visa) // 75,
        avg_taken=avg_taken,
        separate_room=separate_room,
        separate_room_beds=separate_room_beds,
    )
    print(f"Final Rate : {quote['final_rate']}")
