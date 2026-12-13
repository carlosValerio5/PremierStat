"""Club names as PremierStat uses them.

The app names a club two ways (see prueba/src/lib/clubs.ts): players and teams use a slug
("Manchester-City"), fixtures use the short fixture name ("Manchester City"). FPL has its own
short names ("Man City"), so every FPL club is mapped here, with its home ground for the
match venue (FPL has no venue data).
"""
from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Club:
    slug: str
    short: str
    stadium: str
    code: str


# Keyed by the FPL team name. Includes recent Premier League clubs so later seasons keep working.
CLUBS: dict[str, Club] = {
    "Arsenal": Club("Arsenal", "Arsenal", "Emirates Stadium", "ARS"),
    "Aston Villa": Club("Aston-Villa", "Aston Villa", "Villa Park", "AVL"),
    "Bournemouth": Club("Bournemouth", "Bournemouth", "Vitality Stadium", "BOU"),
    "Brentford": Club("Brentford", "Brentford", "Gtech Community Stadium", "BRE"),
    "Brighton": Club("Brighton-and-Hove-Albion", "Brighton", "The American Express Community Stadium", "BHA"),
    "Burnley": Club("Burnley", "Burnley", "Turf Moor", "BUR"),
    "Chelsea": Club("Chelsea", "Chelsea", "Stamford Bridge", "CHE"),
    "Coventry City": Club("Coventry-City", "Coventry City", "Coventry Building Society Arena", "COV"),
    "Crystal Palace": Club("Crystal-Palace", "Crystal Palace", "Selhurst Park", "CRY"),
    "Everton": Club("Everton", "Everton", "Hill Dickinson Stadium", "EVE"),
    "Fulham": Club("Fulham", "Fulham", "Craven Cottage", "FUL"),
    "Hull City": Club("Hull-City", "Hull City", "MKM Stadium", "HUL"),
    "Ipswich": Club("Ipswich-Town", "Ipswich Town", "Portman Road", "IPS"),
    "Ipswich Town": Club("Ipswich-Town", "Ipswich Town", "Portman Road", "IPS"),
    "Leeds": Club("Leeds-United", "Leeds United", "Elland Road", "LEE"),
    "Leicester": Club("Leicester-City", "Leicester City", "King Power Stadium", "LEI"),
    "Liverpool": Club("Liverpool", "Liverpool", "Anfield", "LIV"),
    "Luton": Club("Luton-Town", "Luton Town", "Kenilworth Road Stadium", "LUT"),
    "Man City": Club("Manchester-City", "Manchester City", "Etihad Stadium", "MCI"),
    "Man Utd": Club("Manchester-United", "Manchester Utd", "Old Trafford", "MUN"),
    "Newcastle": Club("Newcastle-United", "Newcastle Utd", "St James' Park", "NEW"),
    "Nott'm Forest": Club("Nottingham-Forest", "Nott'ham Forest", "The City Ground", "NFO"),
    "Sheffield Utd": Club("Sheffield-United", "Sheffield Utd", "Bramall Lane", "SHU"),
    "Southampton": Club("Southampton", "Southampton", "St Mary's Stadium", "SOU"),
    "Spurs": Club("Tottenham-Hotspur", "Tottenham", "Tottenham Hotspur Stadium", "TOT"),
    "Sunderland": Club("Sunderland", "Sunderland", "Stadium of Light", "SUN"),
    "West Ham": Club("West-Ham-United", "West Ham", "London Stadium", "WHU"),
    "Wolves": Club("Wolverhampton-Wanderers", "Wolves", "Molineux Stadium", "WOL"),
}


def club_for(fpl_name: str, fpl_short_name: str = "") -> Club:
    """The PremierStat club for an FPL team; unknown clubs get a readable fallback."""
    known = CLUBS.get(fpl_name)
    if known:
        return known
    code = (fpl_short_name or fpl_name[:3]).upper()
    return Club(fpl_name.replace(" ", "-"), fpl_name, "", code)
