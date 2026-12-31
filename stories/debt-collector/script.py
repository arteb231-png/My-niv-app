"""The film as data: sequences of lines. (id, who, text, pause after it in seconds[, voice tags])"""

VOICES = {
    "narrator": "EkK5I93UQWFDigLMpZcX",   # JM, husky
    "collector": "dPah2VEoifKnZT37774q",  # Knox Dark, deep and dry
    "greg": "qA5SHJ9UjGlW2QwXWR7w",       # Joe
    "maya": "tnVKC6NjwhdRxoQIfKue",       # Lyan
    "granny": "5u41aNhyCU6hXOcjPPv0",     # Carol
    "painter": "zYcjlYFOd3taleS0gkk3",    # Inferno, theatrical
    "merchant": "CeNX9CMwmxDxUF5Q2Inm",   # Johnny Dynamite
    "baker": "MDLAMJ0jxkpYkjXbmG4t",      # Jerry B., jolly
    "theo": "24EI9FmmGvJruwUi7TJM",       # Lowy, gentle
    "iris": "QzgYVYSNBgksoEWDkpKt",       # Amanda Beans, warm
    "dale": "Z2fsAwk7IblvPhYzfslC",       # Davis
    "sam": "f4hZk02n63ghX4uWc95k",        # Callan, sincere
    "fan": "WtA85syCrJwasGeHGH2p",        # Ember, a neighbour with a phone
}

N, C = "narrator", "collector"
FILM = [
    ("street", [
        ("s1", N, "Every December thirty-first, the Debt Collector shows up at eleven fifty-five.", .25),
        ("s2", N, "No badges. No mercy. Just a list of every promise you broke this year.", .45),
        ("s3", N, "Miss the gym? He takes your sneakers.", .75),
        ("s4", N, "Ghost your mom? He takes your Wi-Fi.", .8),
        ("s5", N, "Told the dentist you floss? Buddy... he brought a bag.", .7),
        ("s6", N, "Midnight hits, and unpaid debts roll over. With interest.", .5),
        ("s7", N, "He is never early. He is never wrong. And he has never, ever accepted \"new year, new me.\"", .6),
        ("s8", C, "Evening. Promises, please.", .7),
    ]),
    ("greg", [
        ("g1", N, "Door one. Greg swore he'd hit legs every Tuesday. He went twice. In January.", .35),
        ("g2", C, "Fifty-two Tuesdays, Gregory. Two visits. One was for the smoothie bar.", .2),
        ("g3", "greg", "That was active recovery!", .2),
        ("g4", C, "Receipt says otherwise.", .5),
        ("g5", "greg", "Bro, the treadmill was emotionally unavailable!", .35),
        ("g6", C, "The treadmill filed a missing person report.", .6),
        ("g7", N, "Boom. Protein shaker, gone. Pre-workout, turned to dust.", .3),
        ("g8", "greg", "Not the blue raspberry!", .5),
        ("g9", C, "Fifty leg days, carried over. Plus interest.", .25),
        ("g10", "greg", "What's the interest?", .4),
        ("g11", C, "Stairs.", .8),
        ("g12", N, "Next.", .4),
    ]),
    ("maya", [
        ("m1", N, "Door two. Maya promised she'd visit home for the holidays. Instead, she sent a \"thinking of you\" GIF. From an airport lounge.", .35),
        ("m2", "maya", "In my defense, it was a really good GIF. The turkey was dancing.", .3),
        ("m3", C, "GIFs don't count as presence.", .45),
        ("m4", "maya", "I was going to call. The Wi-Fi was bad.", .25),
        ("m5", C, "Your mother set two plates.", 1.1),
        ("m6", "maya", "...Two?", .8, "[quietly]"),
        ("m7", N, "He stamps her ledger, confiscates her suitcase wheels, and... wait. Is that Granny?", .5),
        ("m8", "granny", "You're late, clipboard. Half this street owes me breakfast.", .35),
        ("m9", C, "Ma'am. It is four minutes to midnight.", .2),
        ("m10", "granny", "Then it's almost breakfast.", .6),
        ("m11", N, "Even the Collector takes a half-step back. Nobody audits the pan.", .5),
        ("m12", "granny", "You. Airport girl. Eat something. Then call your mother.", .25),
        ("m13", "maya", "Yes, ma'am.", .5),
        ("m14", N, "Back to work.", .4),
    ]),
    ("square", [
        ("q1", N, "Three minutes left, and the line just wrapped around the square. Because nothing gets people out of the house like the word \"overdue.\"", .3),
        ("q2", N, "The painter tries to bribe him with a portrait.", .3),
        ("q3", "painter", "Behold! I have captured your inner warmth.", .4),
        ("q4", C, "That is a filing cabinet.", .25),
        ("q5", "painter", "Exactly!", .6),
        ("q6", N, "The merchant offers three future favors.", .25),
        ("q7", "merchant", "Three future favors, my friend! No refunds, no questions, no expiration date!", .25),
        ("q8", C, "You owe those same three favors to nine other people.", .3),
        ("q9", "merchant", "So... you want in?", .7),
        ("q10", N, "None of it sticks.", .35),
        ("q11", C, "Save the speeches. We're heading to the clocktower.", .7),
        ("q12", N, "Because the worst debtors aren't the ones who lied. They're the ones who kept a receipt they never meant to cash.", 1.0),
    ]),
    ("bakery", [
        ("b1", N, "Now the clock hits eleven fifty-seven, and the street stops laughing for half a second.", .4),
        ("b2", N, "The baker tries to pay with cinnamon rolls. He swore he'd finally take a vacation in July. He didn't.", .3),
        ("b3", "baker", "The dough needed me!", .3),
        ("b4", C, "Your suitcase still has the price tag on it, Walter.", .5),
        ("b5", "baker", "But if I leave, who feeds the town?", .3),
        ("b6", C, "In July, they had cereal. There were survivors.", .6),
        ("b7", N, "The Collector checks the ink, taps the margin, and the oven door slams shut with a polite little click.", .7),
        ("b8", C, "Closed. One week. Doctor's orders.", .25),
        ("b9", "baker", "You're not a doctor.", .35),
        ("b10", C, "And you're not an oven.", .9),
        ("b11", "baker", "...What do people even do on a beach?", .4, "[quietly]"),
        ("b12", C, "Nothing. That's the job.", .8),
    ]),
    ("theo", [
        ("t1", N, "Door four. The guy who promised to read those forty books sitting on his nightstand. Dust rises like snow.", .5),
        ("t2", "theo", "I bought them for the aesthetic.", .5, "[whispers]"),
        ("t3", C, "Aesthetic isn't legal tender.", .5),
        ("t4", "theo", "I did start one!", .25),
        ("t5", C, "You read the dedication.", .3),
        ("t6", "theo", "It was very moving.", .7),
        ("t7", C, "One page. Tonight. Before the phone.", .5),
        ("t8", "theo", "One page? That's it?", .3),
        ("t9", C, "That's how all of them start.", .5),
        ("t10", "theo", "And the other thirty-nine?", .3),
        ("t11", C, "They're books. They're very good at waiting.", .8),
    ]),
    ("clock", [
        ("c1", N, "At the corner, the clockmaker isn't even arguing. She's holding three tiny brass gears she swore she'd return to the town hall three winters ago.", .4),
        ("c2", "iris", "I kept telling myself the bell could wait one more week.", .5),
        ("c3", C, "It hasn't rung in three years.", .5),
        ("c4", "iris", "I know. I listen for it every night.", .7, "[quietly]"),
        ("c5", N, "She hands them over without a blink. And for the first time, the Collector's pen hesitates.", 1.0),
        ("c6", C, "Nobody ever just... pays.", .5),
        ("c7", "iris", "They were heavier than they look.", .8),
        ("c8", C, "The tower's open. You've got two minutes.", .4),
        ("c9", "iris", "You're giving them back?", .4),
        ("c10", C, "I'm collecting a bell.", .9),
    ]),
    ("diner", [
        ("d1", N, "Two minutes left. A crowd gathers by the diner window, phones raised, waiting for the usual humiliation.", .25),
        ("d2", "fan", "Ooh, do Greg again! Do Greg!", .4),
        ("d3", N, "Instead, the ledger flips to the middle pages. The messy ones nobody posts about.", .7),
        ("d4", "maya", "I'll call tomorrow.", .6, "[quietly]"),
        ("d5", "greg", "We'll catch up next month.", .7, "[quietly]"),
        ("d6", "sam", "I'm fine. Don't worry about me.", 1.0, "[quietly]"),
        ("d7", N, "One by one, the excuses get thinner. One by one, the phones come down.", .7),
        ("d8", N, "A guy in a Santa hat tries to bluff his way through with a loud toast.", .2),
        ("d9", "dale", "To the best year ever! To big plans! To everybody who said they'd be here to--", .9, "[shouting happily, then voice cracking]"),
        ("d10", N, "His voice cracks right on the punchline.", .8),
        ("d11", "granny", "Sit down, honey. I made extra.", .8, "[gently]"),
        ("d12", N, "Even the cat, sitting inside an empty cardboard box on the counter, doesn't bother pretending to work tonight.", .5),
        ("d13", C, "You're paid up.", .9),
    ]),
    ("ridge", [
        ("r1", N, "Forty seconds to midnight. The Collector climbs the stairs toward the quietest house on the ridge. The one with a single porch light, and no party music.", .4),
        ("r2", N, "The neighbors hold their breath. Everyone assumes this is where the hammer finally drops. That some old grudge is about to be collected, in front of the whole block.", .4),
        ("r3", "greg", "Wait. Isn't that Sam's place?", .3, "[whispers]"),
        ("r4", "maya", "Sam drove me to the airport.", .35),
        ("r5", "baker", "Sam fixed my pipes. On Christmas.", .35),
        ("r6", "greg", "Sam spotted me. In January. ...Both times.", .7),
        ("r7", "granny", "And which one of you ever knocked on his door?", 1.3),
        ("r8", N, "He knocks once.", .8),
        ("r9", N, "Twice.", .9),
    ]),
    ("sam", [
        ("p1", N, "The door opens to a man who kept every promise to everyone else. Covered shifts. Answered texts at two a.m. Drove friends to the airport. Showed up when the pipes burst.", .5),
        ("p2", "sam", "Am I late?", .8, "[tired, soft]"),
        ("p3", N, "The Collector opens the final page. There are no names of exes. No unpaid invoices. No forgotten favors. Just one line, written in faint red ink.", .7),
        ("p4", C, "You promised you'd ask for help... before you broke.", 1.6, "[softly]"),
        ("p5", "sam", "I didn't want to bother anybody.", .8, "[quietly]"),
        ("p6", C, "I know. It's the only debt on this street nobody else could see.", 1.0, "[softly]"),
        ("p7", N, "Ten seconds. The town square goes dead silent. The Collector doesn't stamp the book. He closes it softly, slides a warm mug across the table, and says...", .4),
        ("p8", C, "Midnight's coming either way. Pay yourself first this year.", 1.2, "[softly]"),
        ("p9", "sam", "Could you... stay a minute?", 1.0, "[voice breaking softly]"),
        ("p10", C, "That's all it ever cost.", 1.4, "[warmly, softly]"),
    ]),
    ("midnight", [
        ("z1", N, "The bell rings.", 2.6),
        ("z2", N, "Confetti falls, slow and heavy, over the diorama rooftops. Nobody checks their phone. Nobody makes a joke.", 1.4),
        ("z3", "granny", "Move over, clipboard. He hasn't eaten.", .9, "[warmly]"),
        ("z3a", "sam", "You all... came up here?", .6, "[surprised, soft]"),
        ("z3b", "baker", "You fixed my pipes. I brought rolls.", .7, "[warmly]"),
        ("z3c", "maya", "Hi, Mom. No, nothing's wrong. I just wanted to call.", .9, "[on the phone, softly]"),
        ("z3d", "greg", "Forty-eight... forty-nine... fifty. Does that count... as leg day?", .4, "[out of breath, panting]"),
        ("z3e", C, "One down.", 1.2),
        ("z4", N, "And somewhere between the last chime and the first breath of January, the debt finally clears.", 2.4),
        ("z5", C, "Same time next year.", 2.2),
    ]),
]

if __name__ == "__main__":
    lines = [x for _, q in FILM for x in q]
    text = " ".join(x[2] for x in lines)
    print(len(lines), "lines", len(text.split()), "words", sum(len(x[2]) + len(x[4] if len(x) > 4 else "") for x in lines), "characters", round(sum(x[3] for x in lines), 1), "s of pauses")
