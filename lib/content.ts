export type TrekGuide = {
  slug: string;
  title: string;
  difficulty: string;
  distance: string;
  elevation: string;
  season: string;
  region: string;
  excerpt: string;
  body: string[];
};

export type Story = {
  slug: string;
  category: string;
  date: string;
  title: string;
  excerpt: string;
  body: string[];
};

export const trekGuides: TrekGuide[] = [
  { slug: "shivagange", title: "Shivagange", difficulty: "Easy to moderate", distance: "4 km", elevation: "1,368 m", season: "October to February", region: "Tumkur, Karnataka", excerpt: "A sacred granite hill where the climb passes through a living pilgrimage landscape, with temple steps, rocky views and an early start worth waking for.", body: ["Shivagange is more than a staircase to a viewpoint. The climb moves through shrines, temple steps and exposed rock before opening onto wide views of the surrounding countryside.", "Go early, wear shoes with grip and treat the hill first as an active pilgrimage site. Access and local instructions can change, so check at the base before starting."] },
  { slug: "madhugiri-fort", title: "Madhugiri Fort", difficulty: "Moderate", distance: "7 km", elevation: "1,199 m", season: "October to February", region: "Madhugiri, Tumakuru", excerpt: "Ancient gateways, steep granite and a fort route that rewards a steady pace with big skies over the district.", body: ["Madhugiri rises over Tumakuru on a massive granite monolith. Its gateways, ramparts and water structures make the approach feel like a walk through a layered piece of history.", "The upper sections become steep and exposed. Keep both hands free where needed, take breaks before you are tired and leave enough energy for the descent."] },
  { slug: "ramadevarabetta", title: "Ramadevarabetta", difficulty: "Moderate", distance: "4 km", elevation: "790 m", season: "October to February", region: "Ramanagara, Karnataka", excerpt: "A rocky hill with a temple at its summit and an important role as a vulture sanctuary, close enough for a full day outside Bengaluru.", body: ["Ramadevarabetta is a compact hill route with granite cliffs, a temple summit and a landscape that changes quickly as the trail climbs.", "Because it is a living sanctuary and religious site, arrive quietly, follow local instructions and avoid disturbing nesting or roosting areas."] },
  { slug: "kudremukh", title: "Kudremukh", difficulty: "Easy to moderate", distance: "14 km", elevation: "1,894 m", season: "October to March", region: "Chikkamagaluru, Karnataka", excerpt: "Rolling grasslands, forest trails and a long green ridge in one of the Western Ghats' most memorable landscapes.", body: ["Kudremukh rewards a patient day. The trail moves between forest and grassland, with views that reveal themselves slowly rather than all at once.", "Carry enough water, pack a rain layer and check permits and weather with the local forest office or trip lead before you go."] },
  { slug: "skandagiri", title: "Skandagiri", difficulty: "Moderate to difficult", distance: "8 km", elevation: "1,450 m", season: "November to February", region: "Chikkaballapur, Karnataka", excerpt: "A night hike above the clouds, with rocky trails, fort ruins and a sunrise that depends on patient weather.", body: ["Skandagiri is best approached as a night hike, with headlamps, a measured pace and attention to the surface underfoot.", "Permits, access and weather can change. Confirm the current route and meeting instructions before starting, and stay with your group on the descent."] },
  { slug: "savandurga", title: "Savandurga", difficulty: "Moderate to difficult", distance: "5 km", elevation: "1,226 m", season: "October to February", region: "Magadi, Karnataka", excerpt: "One of Karnataka's iconic granite hills: a steady rock climb, wide sunrise views and a route that asks for respect.", body: ["Savandurga is a broad granite climb with sections that feel more like scrambling than walking. Good grip, patience and an early start make the route more enjoyable.", "Avoid the route in wet or stormy conditions, follow local safety advice and do not push beyond your comfort for a viewpoint."] },
];

export const stories: Story[] = [
  { slug: "first-sunrise-trek", category: "Trek guide", date: "06 Nov 2026", title: "How to prepare for your first sunrise trek", excerpt: "A little preparation means less scrambling in the dark and more time to enjoy the trail.", body: ["Before booking, check the meeting point, pickup and return times, route length, terrain, inclusions and cancellation terms. Choose a route for the day you are having, not the photo you saw online.", "The night before, charge your phone and headlamp, lay out comfortable clothes, pack water and snacks, and keep any personal medication easy to reach. Wear tried-in shoes with grip and leave a little room for the morning to unfold."] },
  { slug: "fitness-with-a-view", category: "Community & fitness", date: "19 Oct 2026", title: "Fitness should have a view", excerpt: "What if a workout came with a sunrise and a view worth pausing for?", body: ["The outdoors gives movement a story. A climb becomes a series of small decisions: take the next step, drink some water, notice the light, wait for a friend.", "We want active plans to feel varied, welcoming and shared. If you finish wanting to move again next week, that is a better measure than one perfect route."] },
  { slug: "weekend-circle", category: "Community", date: "02 Oct 2026", title: "A different kind of weekend circle", excerpt: "A good outdoor group is not made of people who are all fast or fearless. It is made of people who check in.", body: ["A trek, run or easy weekend walk gives us something positive to share. Nobody has to pretend to be fitter than they are, and nobody should be pressured into a challenge they do not want.", "The kind of circle we hope for is built by making a good alternative easy to say yes to: a walk instead of another evening indoors, a weekend that ends with tired legs and a clear head."] },
  { slug: "solo-trip-small", category: "Solo travel", date: "17 Sep 2026", title: "Your first solo trip can begin small", excerpt: "Freedom feels better when the logistics are clear and you keep your choices close.", body: ["Your first solo trip does not need to be far away. Start with a short outing or join a reputable small-group experience where the logistics are clear.", "Share your route with someone you trust, keep important contacts accessible and trust your judgment if something feels off. Solo does not have to mean unprepared or isolated."] },
];

