from package import calculate_package


def print_nights(leg1, madina, leg2):
    """Display the nights distribution across Makkah and Madina."""
    print(
        f"nights distribution : \n Makkah Pak: {leg1} \n"
        f" Madina Pak: {madina} \n Makkah Pak: {leg2}"
    )


def get_nights_distribution(days):
    """Compute default nights distribution or accept a custom one from the user."""
    city2_nights = int((days / 2) - 1)
    city1_leg1_nights = int((days - city2_nights) / 2)
    city1_leg2_nights = city1_leg1_nights

    print_nights(city1_leg1_nights, city2_nights, city1_leg2_nights)
    print("1- continue \n2- modify")
    if input() == "1":
        return city1_leg1_nights, city2_nights, city1_leg2_nights

    nights = input("Enter coma separated nights as Makkah Pak, Madina Pak, Makkah pak: ")
    leg1, madina, leg2 = [int(n.strip()) for n in nights.split(",")]
    if leg1 + madina + leg2 != days:
        print("Mismatch")
        return None

    print_nights(leg1, madina, leg2)
    return leg1, madina, leg2


while True:
    ticket = int(input("Ticket price: "))
    visa = int(input("Visa price: ")) * 75
    days = int(input("Enter number of days e.g 10,15 or 21: "))

    distribution = get_nights_distribution(days)
    if distribution is None:
        continue

    separate_room = input("Private room yes/no: ") == "yes"
    separate_room_beds = int(input("Separate room beds? : ")) if separate_room else 0

    print("1- shuttle\n2- 10-15min walk\n3- 5-10min walk\n4- 15-20min walk (outside Kubri): ")
    input()
    calculate_package(*distribution, ticket, visa, separate_room, separate_room_beds)
