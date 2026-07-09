// Curricula + seed data — v3 (statuses, scheduling, response levels)
window.CURRICULA = {
  ea: {
    name: "Elohim Academy",
    short: "EA",
    lessons: [
      "The Secret of the Forgiveness of Sins and Christ Ahnsahnghong",
      "The Savior of Each Age and the New Name",
      "The Tree of Life and Christ Ahnsahnghong",
      "Jerusalem Mother",
      "Heavenly Family and Earthly Family",
      "Keep the Sabbath Day Holy",
      "Passover, the Way to Eternal Life",
      "Cross-Reverence Is Idolatry",
      "Be Baptized Immediately",
      "The Bible Is Fact",
      "Whom Does the Bible Testify About?",
      "King David and Christ Ahnsahnghong",
      "God Who Built Zion",
      "Heavenly Wedding Banquet",
      "The History of Abraham's Family",
      "The Prophecy of Daniel 2, 7",
      "The Prophecy of Revelation 13",
      "The Prophecy of Revelation 17, 18",
      "The Law of Tithe",
      "The City of Refuge and the Earth",
      "The Trinity",
      "The Order of Melchizedek",
      "Mother, the Source of the Water of Life",
      "Weeds and Wheat",
      "The Church Bought With God's Own Blood",
      "What Is the Gospel?",
      "You Shall Have No Other Gods Before Me",
      "The Work of God's Putting a Seal",
      "The Book of Life",
      "The Soul Exists",
      "The Church Established by the Root of David",
      "The Last Adam and Christ Ahnsahnghong",
      "The Bible Is a Book of Prophecy",
      "What Day of the Week Is the Biblical Sabbath?",
      "The True Meaning of the Passover",
      "The Law of Moses and the Law of Christ",
      "Moses and Jesus (Meaning of the Cross)",
      "Who Are False Prophets?",
      "Blessings Through Tithing",
      "About Food",
      "The Words of God Are Absolute",
      "Apart From Me, You Can Do Nothing",
      "The Commands of God and the Rules of Men",
      "Watch Out for False Prophets",
      "The Reign of God and the Reign of the Devil",
      "The Law of Life and the Law of Death",
      "Jesus' Second Coming and the Last Judgment",
      "Coming on the Clouds",
      "The Lesson From the Fig Tree",
      "God's Coming From the East"
    ]
  },
  som: {
    name: "Staff of Moses",
    short: "SM",
    lessons: [
      "Two Meanings of the Wife of Christ",
      "The Bride in Rev 22:17 Indicates the Church (Saints)",
      "The Bride of the Lamb in Rev 19:7 Indicates the Church (Saints)",
      "The \"Us\" in Ge 1:26 Refers to the Triune God",
      "God Cannot Be Two Because the Bible Says God Is One",
      "Subject 6", "Subject 7", "Subject 8", "Subject 9", "Subject 10",
      "Subject 11", "Subject 12", "Subject 13", "Subject 14", "Subject 15",
      "Subject 16", "Subject 17", "Subject 18", "Subject 19",
      "The Sabbath and the Feasts Were Abolished (Quoting Gal 4:10)"
    ]
  },
  pa: {
    name: "Preaching Academy",
    short: "PA",
    lessons: Array.from({ length: 50 }, (_, i) => "Subject " + (i + 1))
  }
};

window.SEED_TEAM = ["You", "Sky", "Elder Kim"];

(function () {
  const day = 86400000;
  const d = (n) => new Date(Date.now() - n * day).toISOString();
  const dp = (n) => new Date(Date.now() + n * day).toISOString();
  window.SEED_CONTACTS = [
    {
      id: "c1", name: "Dominic", phone: "(555) 201-8834",
      metWith: ["You", "Sky"], metAt: "Downtown preaching", metDate: d(21),
      status: "active", completed: { ea: [1, 2, 3] },
      scheduled: [{ when: dp(2), track: "ea", subjects: [{ k: "ea", n: 4 }], mode: "in_person" }],
      log: [
        { t: "study", mode: "in_person", subjects: [{ k: "ea", n: 3 }], response: 5, date: d(2), by: "You", note: "Very engaged, asked about the Tree of Life" },
        { t: "text", outcome: "replied", response: 4, date: d(4), by: "You" },
        { t: "study", mode: "virtual", subjects: [{ k: "ea", n: 2 }], response: 4, date: d(8), by: "You" },
        { t: "text", outcome: "they_texted", response: 4, date: d(9), by: "You" },
        { t: "study", mode: "in_person", subjects: [{ k: "ea", n: 1 }], response: 3, date: d(13), by: "Sky" },
        { t: "call", outcome: "answered", response: 3, date: d(15), by: "You" },
        { t: "call", outcome: "no_answer", date: d(20), by: "You" }
      ]
    },
    {
      id: "c2", name: "Maria S.", phone: "(555) 318-0042",
      metWith: ["You"], metAt: "Bus stop, 5th Ave", metDate: d(45),
      status: "active", completed: { ea: [1, 2, 3, 4, 5, 6, 7], som: [1] },
      scheduled: [],
      log: [
        { t: "church", response: 5, date: d(3), by: "You", note: "Came to Sabbath service!" },
        { t: "study", mode: "in_person", subjects: [{ k: "ea", n: 6 }, { k: "ea", n: 7 }, { k: "som", n: 1 }], response: 5, date: d(6), by: "You" },
        { t: "call", outcome: "they_called", response: 4, date: d(7), by: "You" },
        { t: "study", mode: "virtual", subjects: [{ k: "ea", n: 5 }], response: 4, date: d(18), by: "You" },
        { t: "call", outcome: "answered", response: 3, date: d(20), by: "You" }
      ]
    },
    {
      id: "c3", name: "James T.", phone: "(555) 774-2210",
      metWith: ["You", "Sky", "Elder Kim"], metAt: "Campus outreach", metDate: d(30),
      status: "follow_up", completed: { ea: [1] },
      scheduled: [],
      log: [
        { t: "status", status: "follow_up", date: d(8), by: "Sky", note: "Busy season at work — try again in a couple weeks" },
        { t: "text", outcome: "no_reply", date: d(9), by: "Sky" },
        { t: "call", outcome: "no_answer", date: d(11), by: "You" },
        { t: "study", mode: "virtual", subjects: [{ k: "ea", n: 1 }], response: 2, date: d(16), by: "Sky" }
      ]
    },
    {
      id: "c4", name: "Aaliyah", phone: "(555) 640-9917",
      metWith: ["Sky"], metAt: "Park preaching", metDate: d(12),
      status: "active", completed: {},
      scheduled: [{ when: dp(5), track: "ea", subjects: [{ k: "ea", n: 1 }], mode: "virtual" }],
      log: [
        { t: "text", outcome: "replied", response: 4, date: d(5), by: "Sky", note: "Wants to study next week" },
        { t: "call", outcome: "no_answer", date: d(8), by: "Sky" }
      ]
    },
    {
      id: "c5", name: "Peter O.", phone: "(555) 883-1276",
      metWith: ["You"], metAt: "Laundromat", metDate: d(60),
      status: "active", completed: { som: [1, 2] },
      scheduled: [],
      log: [
        { t: "call", outcome: "no_answer", date: d(14), by: "You" },
        { t: "text", outcome: "no_reply", date: d(14), by: "You" },
        { t: "study", mode: "in_person", subjects: [{ k: "som", n: 2 }], response: 3, date: d(26), by: "You" },
        { t: "visit", response: 4, date: d(33), by: "You" },
        { t: "study", mode: "in_person", subjects: [{ k: "som", n: 1 }], response: 4, date: d(40), by: "You" }
      ]
    },
    {
      id: "c6", name: "Rob K.", phone: "(555) 402-5561",
      metWith: ["You"], metAt: "Street preaching", metDate: d(38),
      status: "dnc", completed: {},
      scheduled: [],
      log: [
        { t: "status", status: "dnc", date: d(15), by: "You", note: "Asked not to be contacted again" },
        { t: "call", outcome: "answered", response: 1, date: d(15), by: "You" },
        { t: "text", outcome: "no_reply", date: d(22), by: "You" }
      ]
    }
  ];
})();
