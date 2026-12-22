// Kharis Church messages, broken down for study.
//
// Titles, dates, speakers, passages and the one-line "about" come from the church's own
// podcast listing (Messages by David Antwi) and are reworded here. Everything else is a
// study guide written for this game from the Bible passage. It is not a transcript and
// does not quote the preacher: every screen says so and links to the message itself.
// Scripture quotations are KJV (public domain).

export const PODCAST = "https://podcasts.apple.com/gb/podcast/messages-by-david-antwi/id1069725119";
export const NOTE = "Study notes written for Kairos from the Bible passage and the church's published description. They are not the preacher's words. Listen to the message for the full teaching.";

const ep = (slug, i) => `https://podcasts.apple.com/gb/podcast/${slug}/id1069725119?i=${i}`;
const p = (title, text, ref) => ({ title, text, ref });
const w = (word, meaning) => ({ word, meaning });
const q = (ask, options, why) => ({ ask, options: options.map((label, i) => ({ label, ok: i === 0 })), why });

/** Newest first. `service`: "sunday" or "kp2" (Kharis Phase Two). */
export const MESSAGES = [
  {
    id: "christmas-right", title: "Getting Christmas Right", speaker: "David Antwi", service: "sunday", date: "2026-12-13", minutes: 47, series: null, theme: "Christmas", emblem: "sun",
    ref: "Galatians 4:4-7", verse: "But when the fulness of the time was come, God sent forth his Son, made of a woman, made under the law.", link: ep("getting-christmas-right", "1000808113414"),
    about: "Jesus coming to earth was God's plan from the start, to deal with sin and make us God's children.",
    idea: "Christmas is a rescue. God sent his Son so that slaves could become sons and daughters.",
    setting: "Paul is writing to churches in Galatia who had started to think that keeping rules would make God accept them. He takes them back to why Jesus was born.",
    points: [
      p("God chose the moment", "Jesus was not a back-up plan. \"The fulness of the time\" means the right moment, the one God had been preparing. If he was on time then, you can trust his timing now.", "Galatians 4:4"),
      p("He came all the way down", "\"Made of a woman, made under the law\": he was truly human and lived under the same commands we break. He can stand in our place because he became one of us.", "Galatians 4:4; Hebrews 2:14"),
      p("He came to buy us back", "To redeem is to pay for someone's freedom. We could not work our way out of sin, so he paid the price.", "Galatians 4:5"),
      p("He came to bring us home", "God does more than forgive and send us off. He adopts us, gives us his Spirit, and we call him Father.", "Galatians 4:5-7; Romans 8:15"),
    ],
    words: [w("Redeem", "To buy back, as when someone paid to set a slave free."), w("Adoption", "Being brought into a family with the full rights of a child."), w("Abba", "The everyday Aramaic word a child used for Father.")],
    mixup: "It's easy to think Christmas is about being good enough for God. Galatians says the opposite: God came to us while we were still stuck.",
    live: ["Read Galatians 4:4-7 with someone before Christmas Day", "Invite one person to a carol service", "Start your prayers this week with the word Father, and mean it"],
    talk: ["Do you relate to God more like a worker or like a child? Why?", "Who around you will feel alone this Christmas?"],
    prayer: "Father, thank you for sending your Son for me. Help me to live as your child and not as a slave. Amen.",
    check: [
      q("Why did God send his Son, according to Galatians 4:5?", ["To redeem us and adopt us", "To give us more rules", "To reward good people"], "He came \"to redeem them that were under the law, that we might receive the adoption of sons\"."),
      q("Your friend says, \"I'll come to God when I've sorted my life out.\" What fits this passage?", ["Come now. He came for people who couldn't free themselves", "Good plan, get cleaned up first", "It doesn't matter what you believe"], "Redemption is for people who can't pay their own way out."),
    ],
  },
  {
    id: "portraits-5", title: "The Portraits of Christ: Part 5", speaker: "David Antwi", service: "sunday", date: "2026-12-06", minutes: 54, series: "The Portraits of Christ", theme: "Knowing Jesus", emblem: "sun",
    ref: "2 Corinthians 3:12-18", verse: "But we all, with open face beholding as in a glass the glory of the Lord, are changed into the same image from glory to glory, even as by the Spirit of the Lord.", link: ep("the-portraits-of-christ-part-5", "1000807326695"),
    about: "Pictures of Christ across the Bible, from Old Testament shadows to the giver of gifts who grows us up.",
    idea: "You become like what you look at. Keep looking at Jesus and the Spirit will change you.",
    setting: "When Moses came down from the mountain his face shone, and he covered it with a veil (Exodus 34). Paul says that in Christ the veil comes off.",
    points: [
      p("A veil can hide Christ from a Bible reader", "People can read Scripture for years and miss who it is about. The veil is taken away when a person turns to the Lord.", "2 Corinthians 3:14-16"),
      p("The Old Testament draws his outline", "The lamb, the priest, the temple and the king are like shadows on a wall. Christ is the one casting them.", "Colossians 2:17"),
      p("Looking changes us", "The verse says we are changed by beholding. Growth is less about gritting your teeth and more about keeping your eyes on him.", "2 Corinthians 3:18"),
      p("He gives gifts so we can grow up", "Christ gives people and gifts to his church so that all of us reach maturity together.", "Ephesians 4:8-13"),
    ],
    words: [w("Veil", "A cover over the face. Here, whatever stops us seeing Christ."), w("Glass", "The old word for a mirror."), w("From glory to glory", "Step by step. Real change usually takes time.")],
    mixup: "\"Changed\" doesn't mean instantly perfect. \"From glory to glory\" describes a journey with the Spirit.",
    live: ["Read one chapter of a Gospel each day and write down one thing you see about Jesus", "Choose one habit you want the Spirit to change and pray about it daily", "Use a gift God gave you to help someone at church"],
    talk: ["What gets most of your attention in a normal day?", "Where have you slowly changed since you first believed?"],
    prayer: "Lord Jesus, take away anything that stops me seeing you, and make me more like you. Amen.",
    check: [
      q("How are we changed in 2 Corinthians 3:18?", ["By beholding the Lord, through his Spirit", "By trying harder than others", "By hiding our faults"], "We behold his glory \"and are changed\", by the Spirit of the Lord."),
      q("You read the Bible daily but it feels like homework. What could you try?", ["Ask, \"What does this show me about Jesus?\"", "Stop reading", "Only read verses about success"], "The veil lifts when we turn to the Lord. Look for him as you read."),
    ],
  },
  {
    id: "portraits-4", title: "The Portraits of Christ: Part 4", speaker: "David Antwi", service: "sunday", date: "2026-11-22", minutes: 51, series: "The Portraits of Christ", theme: "Grace and peace", emblem: "cross",
    ref: "Philippians 3:7-10", verse: "But what things were gain to me, those I counted loss for Christ.", link: ep("the-portraits-of-christ-part-4", "1000803734147"),
    about: "Christ in Ephesians as the Saviour by grace and the Peacemaker who brings people near to God and to each other.",
    idea: "What you need most can't be earned. Christ gives it, and then he makes one family out of strangers.",
    setting: "Paul had an impressive religious record. In Philippians 3 he puts it all in the loss column next to knowing Christ. Ephesians 2 explains why: we are saved by grace.",
    points: [
      p("Saved by grace", "Grace is a gift for people who don't deserve it. If you could earn it, you could boast about it.", "Ephesians 2:8-9"),
      p("Good works come after", "We are not saved by good works, but we are saved for them. They are the fruit, not the root.", "Ephesians 2:10"),
      p("He is our peace", "Jews and Gentiles lived with a wall between them. At the cross Christ broke it down and made one new people.", "Ephesians 2:13-16"),
      p("Knowing him is worth more", "Paul's aim was to know Christ himself, not simply to know facts about him.", "Philippians 3:8-10"),
    ],
    words: [w("Grace", "God's kindness to people who haven't earned it."), w("Reconcile", "To bring enemies back into friendship."), w("Counted loss", "An accounting phrase: moved from the profit column to the loss column.")],
    mixup: "Grace isn't God pretending sin doesn't matter. It cost Jesus the cross.",
    live: ["Make peace with someone you have been avoiding", "Sit with a person from a different background after church", "Thank God for one thing you didn't earn"],
    talk: ["What do you use to feel good enough?", "Is there a wall between you and somebody else?"],
    prayer: "Jesus, thank you that I'm saved by grace. Make me someone who brings peace. Amen.",
    check: [
      q("Where do good works belong in Ephesians 2:8-10?", ["After grace, as the result of it", "Before grace, as the price of it", "Nowhere, they don't matter"], "Not of works, yet \"created in Christ Jesus unto good works\"."),
      q("Two friends in your group have stopped speaking. What does the Peacemaker's example suggest?", ["Help them talk honestly and forgive", "Pick the side you like", "Leave the group chat"], "Christ is \"our peace\" and gave us the ministry of reconciliation (2 Corinthians 5:18)."),
    ],
  },
  {
    id: "portraits-3", title: "The Portraits of Christ: Part 3", speaker: "David Antwi", service: "sunday", date: "2026-11-15", minutes: 42, series: "The Portraits of Christ", theme: "Knowing Jesus", emblem: "book",
    ref: "Acts 13:27", verse: "For they that dwell at Jerusalem, and their rulers, because they knew him not, nor yet the voices of the prophets which are read every sabbath day, they have fulfilled them in condemning him.", link: ep("the-portraits-of-christ-part-3", "1000803018945"),
    about: "The whole Bible is about Jesus: Redeemer, Head of the Church and Source of Life. Worship should rest on who he is.",
    idea: "You can hear the Bible every week and still miss Jesus. Look for him on every page.",
    setting: "Paul is preaching in a synagogue. He says the people in Jerusalem heard the prophets read every Sabbath, yet did not recognise the one the prophets spoke of.",
    points: [
      p("Familiar isn't the same as knowing", "They knew the readings but not the person. Going to church can become a routine too.", "Acts 13:27"),
      p("Redeemer", "In him we have redemption through his blood. That is where our forgiveness comes from.", "Ephesians 1:7"),
      p("Head of the Church", "A head directs and cares for the body. The church belongs to Christ, and each of us is one of its members.", "Ephesians 1:22-23; 4:15-16"),
      p("Source of life", "We were dead in sins and God made us alive together with Christ. He gives life; he doesn't only improve it.", "Ephesians 2:4-5"),
    ],
    words: [w("Prophets", "People who spoke God's message. Many pointed ahead to the Messiah."), w("Head", "The one who leads the body and holds it together."), w("Quickened", "An old word for made alive.")],
    mixup: "Strong feelings in worship are welcome, but they aren't the foundation. Who Jesus is stays true on days you feel nothing.",
    live: ["Read a familiar passage slowly and ask what it shows about Christ", "Before you sing on Sunday, name one true thing about Jesus", "Serve one member of the body this week"],
    talk: ["Which part of church life has become routine for you?", "Redeemer, Head, Source of Life: which do you need most today?"],
    prayer: "Lord, don't let me be close to church and far from you. Open my eyes. Amen.",
    check: [
      q("What had the people in Acts 13:27 missed?", ["That the prophets they heard were speaking about Jesus", "The time of the service", "That the prophets were wrong"], "They heard the prophets each Sabbath but \"knew him not\"."),
      q("You don't feel anything during worship today. What do you do?", ["Worship because of who he is", "Pretend to feel something", "Decide God has left"], "Truth holds us up when feelings come and go."),
    ],
  },
  {
    id: "portraits-2", title: "The Portraits of Christ: Part 2", speaker: "David Antwi", service: "sunday", date: "2026-11-08", minutes: 46, series: "The Portraits of Christ", theme: "Who is Jesus?", emblem: "key",
    ref: "Matthew 16:13-18", verse: "He saith unto them, But whom say ye that I am? And Simon Peter answered and said, Thou art the Christ, the Son of the living God.", link: ep("the-portraits-of-christ-part-2", "1000801588973"),
    about: "Who is at the centre of God's plan? The Messiah who fulfils prophecy and closes the gap between God and people.",
    idea: "Everyone has an opinion about Jesus. He asks for yours.",
    setting: "Near Caesarea Philippi, a place full of shrines to other gods, Jesus asks his disciples what people are saying about him, and then what they say.",
    points: [
      p("Opinions fall short", "John the Baptist, Elijah, Jeremiah: respectful answers, but too small. Calling Jesus a good teacher is still too small.", "Matthew 16:14"),
      p("The question becomes personal", "\"But whom say ye?\" Nobody can borrow their parents' or their pastor's answer.", "Matthew 16:15"),
      p("God opens our eyes", "Jesus tells Peter that the Father showed him this. Pray for people as well as explaining things to them.", "Matthew 16:17"),
      p("He builds his church", "It is his church and he is the builder. The gates of hell will not win.", "Matthew 16:18"),
    ],
    words: [w("Christ / Messiah", "Greek and Hebrew for the Anointed One, the promised King."), w("Son of the living God", "A claim about who Jesus is, not only what he does."), w("Mediator", "Someone who stands between two sides to bring them together (1 Timothy 2:5).")],
    mixup: "Christians have different views on what \"this rock\" means. All agree that the church belongs to Christ and stands on who he is.",
    live: ["Write your own answer to \"Who do you say that I am?\"", "Ask a friend what they think about Jesus, and listen", "Pray by name for one person to see who he is"],
    talk: ["What do your friends say about Jesus?", "When did your answer become your own?"],
    prayer: "Jesus, you are the Christ, the Son of the living God. Help me to say so with my life. Amen.",
    check: [
      q("Why does Jesus ask, \"But whom say ye that I am?\"", ["Each person needs their own answer", "He had forgotten", "To see who was cleverest"], "He moves from what others say to what they say."),
      q("A classmate says, \"Jesus was just a good teacher.\" What is a good reply?", ["\"What do you make of what he said about himself?\"", "\"You're going to hell.\"", "\"Same, probably.\""], "Ask, listen, and open the Gospels together (1 Peter 3:15)."),
    ],
  },
  {
    id: "portraits-1", title: "The Portraits of Christ: Part 1", speaker: "David Antwi", service: "sunday", date: "2026-11-01", minutes: 47, series: "The Portraits of Christ", theme: "Going deeper", emblem: "wave",
    ref: "Colossians 2:2-3", refNote: "The church's listing gives no passage for this one, so this study uses Colossians 2.", verse: "In whom are hid all the treasures of wisdom and knowledge.", link: ep("the-portraits-of-christ-part-1", "1000799476687"),
    about: "Going after Christ himself rather than passing spiritual moments, into a life of grace and peace.",
    idea: "A moment with God is good. A life with God is better.",
    setting: "Paul wanted the believers in Colossae to have full understanding, and he told them where to find it: in Christ.",
    points: [
      p("Don't settle for moments", "A powerful service can start something, but a plant that is watered once doesn't last. Stay with him daily.", "John 15:4"),
      p("The treasure is in him", "Hidden treasure has to be looked for. Reading, asking and praying are how we dig.", "Colossians 2:3; Proverbs 2:4-5"),
      p("Grace and peace grow", "Peter says they are multiplied through knowing God and Jesus our Lord. The more you know him, the more settled you become.", "2 Peter 1:2"),
    ],
    words: [w("Treasures", "Things worth more than the effort of finding them."), w("Abide", "To stay, to make your home somewhere."), w("Portrait", "A picture that helps you know a person. The Bible gives us many of Christ.")],
    mixup: "A quiet week with God isn't a failed week. Roots grow where nobody sees them.",
    live: ["Set a daily time and place to read and pray, even ten minutes", "Keep a notebook with one page for each portrait of Christ you find", "Tell a friend your plan so they can ask how it's going"],
    talk: ["What was your last strong moment with God, and what happened next?", "What usually pushes out your time with him?"],
    prayer: "Lord, I want you more than I want an experience. Teach me to stay close. Amen.",
    check: [
      q("Where are the treasures of wisdom hidden, in Colossians 2:3?", ["In Christ", "In secret books", "In our feelings"], "\"In whom are hid all the treasures of wisdom and knowledge.\""),
      q("Camp was amazing, but two weeks later you feel flat. What helps?", ["Go back to a simple daily time with God", "Wait for the next camp", "Decide it wasn't real"], "\"Abide in me, and I in you\" is for ordinary days."),
    ],
  },
  {
    id: "spirit-and-truth", title: "In Spirit and Truth", speaker: "David Antwi", service: "sunday", date: "2026-10-11", minutes: 48, series: null, theme: "Worship", emblem: "flame",
    ref: "John 4:19-24", verse: "God is a Spirit: and they that worship him must worship him in spirit and in truth.", link: ep("in-spirit-and-truth", "1000796383988"),
    about: "How the Holy Spirit makes Scripture alive in us and connects us with God's truth.",
    idea: "God wants worship that is alive and true: a real heart, led by his Spirit and shaped by his word.",
    setting: "Jesus is talking to a Samaritan woman at a well. Jews and Samaritans argued about the right mountain for worship.",
    points: [
      p("The place isn't the point", "She asks which mountain. Jesus says the hour is coming when it won't depend on a location.", "John 4:20-21"),
      p("In spirit", "Worship comes from the inside, made alive by the Holy Spirit. Lips without a heart are not enough.", "Matthew 15:8"),
      p("In truth", "We worship God as he really is, and his word tells us who that is.", "John 17:17"),
      p("The Father is looking", "\"The Father seeketh such to worship him.\" He went looking for a woman other people avoided.", "John 4:23"),
    ],
    words: [w("Worship", "Giving God the honour he deserves, in songs and in everyday life."), w("Samaritan", "People from Samaria. Most Jews of that time avoided them."), w("Spirit", "The Holy Spirit, God himself living in believers.")],
    mixup: "Spirit and truth aren't rivals. Feeling without truth drifts, and truth without the Spirit dries out.",
    live: ["Pray before you open your Bible: \"Holy Spirit, help me understand\"", "Worship at home once this week with nobody watching", "Obey one thing you read"],
    talk: ["Do you lean more towards feeling or facts?", "What would worship look like on a Tuesday?"],
    prayer: "Father, make my worship real. Fill me with your Spirit and lead me by your word. Amen.",
    check: [
      q("What does worship need, in John 4:24?", ["Spirit and truth", "The right building", "A good singing voice"], "Jesus moves the question from where to how."),
      q("You sing loudly on Sunday but haven't forgiven your brother. What is God after?", ["A heart that matches the song", "Louder singing", "A better seat"], "Be reconciled, then offer your gift (Matthew 5:23-24)."),
    ],
  },
  {
    id: "post-tenebras-lux", title: "Post Tenebras Lux", speaker: "David Antwi", service: "sunday", date: "2026-10-10", minutes: 26, series: "92 Days of Prayer", theme: "Hope", emblem: "sun",
    ref: "Isaiah 60:1", verse: "Arise, shine; for thy light is come, and the glory of the LORD is risen upon thee.", link: ep("post-tenebras-lux", "1000800646139"),
    about: "The Latin title means \"after darkness, light\". Darkness isn't the last chapter once Jesus is in the story.",
    idea: "Darkness is a season. With Jesus it is never the ending.",
    setting: "Isaiah speaks to a people who had known ruin and exile. God tells them to get up, because light has come.",
    points: [
      p("The Bible admits it is dark", "The next verse says darkness covers the earth. Faith doesn't mean pretending things are fine.", "Isaiah 60:2"),
      p("The light comes to you", "\"Thy light is come.\" We don't make it. Jesus says, \"I am the light of the world.\"", "John 8:12"),
      p("Then get up and shine", "Two commands follow the promise: arise and shine. Take one small step in the light you have.", "Isaiah 60:1; Matthew 5:16"),
      p("When it feels quiet, keep watch", "Morning comes even when the night is long. Hold on to what God said while you wait.", "Psalm 30:5; Psalm 130:6"),
    ],
    words: [w("Post tenebras lux", "Latin: after darkness, light."), w("Glory", "God's greatness made visible."), w("Arise", "Get up. Someone has been lying down in grief.")],
    mixup: "Feeling low isn't proof of weak faith. Elijah, David and Jeremiah all had dark days. Talk to someone you trust, and see a doctor if it doesn't lift.",
    live: ["Tell one trusted person how you are really doing", "Do the next small right thing, even if you don't feel like it", "Send a message to someone who is having a hard time"],
    talk: ["Where do you need light at the moment?", "Who stayed with you in a dark season?"],
    prayer: "Jesus, light of the world, shine on me today. Help me take one step. Amen.",
    check: [
      q("Why can they arise in Isaiah 60:1?", ["Because their light has come", "Because they feel better", "Because the problems are gone"], "The command stands on what God has done."),
      q("A friend says, \"I can't see a way out of this.\" What is the best first response?", ["Stay with them, listen, pray, and help them get support", "Tell them to have more faith", "Change the subject"], "Bear one another's burdens (Galatians 6:2). Light often arrives through people."),
    ],
  },
  {
    id: "let-the-bible-live", title: "Let the Bible Live", speaker: "David Antwi", service: "sunday", date: "2026-10-04", minutes: 55, series: null, theme: "The Word", emblem: "book",
    ref: "Hebrews 4:12", verse: "For the word of God is quick, and powerful, and sharper than any twoedged sword.", link: ep("let-the-bible-live", "1000795336222"),
    about: "Success is about how God's word changes the way we live, more than what we collect.",
    idea: "The Bible is alive. Let it read you, not only the other way round.",
    setting: "Hebrews warns believers not to harden their hearts as Israel did in the wilderness. They heard God's word but didn't mix it with faith.",
    points: [
      p("Alive and active", "\"Quick\" means living. God still speaks through what he has spoken.", "Hebrews 4:12"),
      p("It reaches the heart", "It shows us our real thoughts and reasons. That can sting, the way a surgeon's knife does, and for the same purpose.", "Hebrews 4:12-13"),
      p("Hearing needs doing", "James compares hearing without doing to looking in a mirror and forgetting your face.", "James 1:22-25"),
      p("A better kind of success", "Life isn't measured by what we own. The person who meditates on God's word is like a tree by water.", "Luke 12:15; Psalm 1:2-3"),
    ],
    words: [w("Quick", "Old English for alive."), w("Discerner", "One who sees and judges what is really there."), w("Meditate", "To think something over again and again.")],
    mixup: "Reading more chapters isn't the goal by itself. One verse obeyed does more than ten forgotten.",
    live: ["Learn Hebrews 4:12 by heart", "Choose one verse and act on it today", "Swap the first ten minutes of scrolling for Scripture"],
    talk: ["When did a verse last change what you did?", "How would your friends say you measure success?"],
    prayer: "Lord, let your word live in me. Show me what to change and help me do it. Amen.",
    check: [
      q("What does \"quick\" mean in Hebrews 4:12?", ["Living", "Fast to read", "Short"], "It is the old word for alive, as in \"the quick and the dead\"."),
      q("You read about forgiveness this morning. At work, someone is rude. Letting the Bible live means…", ["Acting on what you read", "Posting the verse with their name", "Getting them back"], "\"Be ye doers of the word, and not hearers only.\""),
    ],
  },
  {
    id: "eternally-blessed", title: "Christ: The Eternally Blessed God", speaker: "David Antwi", service: "sunday", date: "2026-09-27", minutes: 49, series: null, theme: "Who is Jesus?", emblem: "temple",
    ref: "1 Timothy 3:16", verse: "And without controversy great is the mystery of godliness: God was manifest in the flesh.", link: ep("christ-the-eternally-blessed-god", "1000792461466"),
    about: "A clear explanation of the faith without superstition: Christ's Jewish roots and the promises God kept in history.",
    idea: "Christian faith stands on what God did in history. You are allowed to think about it.",
    setting: "Paul gives Timothy what looks like an early Christian confession: six short lines that sum up Jesus.",
    points: [
      p("A mystery made known", "In the Bible a mystery is something hidden that God has now shown. It isn't a puzzle for a secret few.", "Colossians 1:26-27"),
      p("God came in the flesh", "Jesus had a birthplace, a family and a trade. He is fully God and fully man.", "John 1:14"),
      p("He came through Israel", "Jesus is a Jewish Messiah, a son of Abraham and David. God kept promises that were centuries old.", "Matthew 1:1; Romans 9:5"),
      p("Kept promises give you an anchor", "If God kept his word then, you can build your life on his word now.", "2 Corinthians 1:20"),
    ],
    words: [w("Manifest", "Made visible, shown openly."), w("Mystery", "A truth once hidden and now revealed."), w("Superstition", "Trusting charms or rituals instead of God.")],
    mixup: "Asking honest questions isn't doubt to be ashamed of. The Bereans checked everything and were praised for it (Acts 17:11).",
    live: ["Write down one question about your faith and look for an answer", "Read Matthew 1 and look up one name you don't know", "Explain who Jesus is to someone in two sentences"],
    talk: ["What is hardest for you to explain about your faith?", "Does it matter to you that Jesus was Jewish?"],
    prayer: "God, thank you that you came near and kept your promises. Help me to know what I believe and why. Amen.",
    check: [
      q("What is a mystery in the New Testament?", ["Something hidden that God has now revealed", "Something nobody can ever know", "A secret for leaders only"], "It was hidden from ages \"but now is made manifest\" (Colossians 1:26)."),
      q("Someone offers you a \"blessed\" bracelet that guarantees exam success. You…", ["Say no, pray, and revise", "Buy two", "Wear it just in case"], "Faith rests on God and his word, not on charms."),
    ],
  },
  {
    id: "deity-of-christ", title: "The Deity of Christ", speaker: "David Antwi", service: "sunday", date: "2026-09-13", minutes: null, series: null, theme: "Who is Jesus?", emblem: "scales",
    ref: "John 5:16-40", verse: "That all men should honour the Son, even as they honour the Father.", link: PODCAST,
    about: "A message from John 5, where Jesus is challenged about who he is.",
    idea: "Jesus claimed to be equal with the Father, and he called witnesses to back it up.",
    setting: "Jesus heals a man on the Sabbath. The leaders object, and his answer makes them angrier: he calls God his own Father.",
    points: [
      p("The claim", "They understood him clearly: he was \"making himself equal with God\".", "John 5:17-18"),
      p("What the Son does", "He gives life and he judges. Those are things only God does.", "John 5:21-22"),
      p("The witnesses", "John the Baptist, the works Jesus did, the Father and the Scriptures all speak for him.", "John 5:33-39"),
      p("The danger", "They searched the Scriptures but would not come to him. You can study and still stay away.", "John 5:39-40"),
    ],
    words: [w("Deity", "Being God."), w("Witness", "Someone who tells what they have seen, as in court."), w("Honour", "To give someone their true worth.")],
    mixup: "\"The Son can do nothing of himself\" doesn't mean he is less than God. It shows the Father and Son always act together (John 5:19).",
    live: ["Read John 5 in one sitting", "Learn one verse you can use when asked if Jesus is God", "Come to him in prayer today, not only to your notes"],
    talk: ["Which of the witnesses do you find strongest?", "How can someone know the Bible and not come to Jesus?"],
    prayer: "Lord Jesus, I honour you as I honour the Father. I come to you for life. Amen.",
    check: [
      q("What did the leaders understand Jesus to be saying in John 5:18?", ["That he was equal with God", "That he was a prophet only", "That the Sabbath was cancelled"], "That is why they were so angry."),
      q("In John 5:39-40, what was missing?", ["They studied but would not come to Jesus", "They hadn't read enough", "They had the wrong scrolls"], "\"And ye will not come to me, that ye might have life.\""),
    ],
  },
  {
    id: "little-things", title: "The Great Power in Little Things", speaker: "Awo Antwi", service: "kp2", date: "2026-04-26", minutes: null, series: null, theme: "Faithfulness", emblem: "coin",
    ref: "Luke 16:10", refNote: "Passage chosen for this study to match the message's theme.", verse: "He that is faithful in that which is least is faithful also in much.", link: PODCAST,
    about: "From David's five stones to the ant, small things and small seasons in the Bible lead to great results.",
    idea: "God trains people in small places. What you do with little matters.",
    setting: "This was preached at Kharis Phase Two. The Bible examples named in the listing are David's stones (1 Samuel 17) and the ant (Proverbs 6).",
    points: [
      p("God uses small tools", "David had five smooth stones and years of practice that nobody watched. One stone was enough.", "1 Samuel 17:40, 49"),
      p("The ant keeps going", "She has no overseer, yet she gathers in summer for the winter. Discipline is doing it when nobody checks.", "Proverbs 6:6-8"),
      p("Look after what you have now", "Being faithful with a small job, a small amount or a small group is how trust is built.", "Luke 16:10"),
      p("Don't despise the season", "Ploughing doesn't look like harvest, but there is no harvest without it.", "Zechariah 4:10; Galatians 6:9"),
    ],
    words: [w("Stewardship", "Looking after something that belongs to someone else. In our case, God."), w("Faithful", "Someone who can be relied on again and again."), w("Season", "A set time. It has a purpose and it ends.")],
    mixup: "This isn't a promise that small effort makes you rich. The reward for faithfulness is God's trust, and more to look after.",
    live: ["Finish one small job you have been putting off", "Save or give a small amount on purpose this week", "Arrive early and help set up"],
    talk: ["What small thing has God given you to look after?", "Who has been quietly faithful in your life?"],
    prayer: "Lord, help me to be faithful today with the little I have. Amen.",
    check: [
      q("What makes the ant wise in Proverbs 6?", ["She works and prepares without being told", "She is stronger than other insects", "She waits for a leader"], "\"Having no guide, overseer, or ruler\"."),
      q("You're asked to stack chairs, but you wanted to lead worship. You…", ["Stack them well and with a good heart", "Say it's beneath you", "Do it badly so they don't ask again"], "Faithful in least, faithful in much."),
    ],
  },
  {
    id: "instruction", title: "Hear Instruction", speaker: "David Antwi", service: "kp2", date: "2026-02-22", minutes: null, series: "KP2 Sunday notes", theme: "Wisdom", emblem: "shield",
    ref: "Proverbs 8:33", verse: "Hear instruction, and be wise, and refuse it not.", link: "https://www.threads.com/@kharisphasetwo",
    titleNote: "The title is ours. KP2 shared notes from this service on its Threads page.",
    about: "KP2's shared notes from this Sunday were about taking instruction, choosing who you listen to, being patient and honouring the people God sends.",
    idea: "Wise people can be taught. One instruction, taken seriously, can save you years.",
    setting: "Proverbs was written to train young people. Wisdom is pictured calling out in the street to anyone who will listen.",
    points: [
      p("Hear it, then act on it", "Hearing in Proverbs includes obeying. Advice you never use can't help you.", "Proverbs 8:33"),
      p("Mind who you listen to", "The people closest to you shape you. Walk with the wise and you become wise.", "Proverbs 13:20"),
      p("Don't rush", "Hurrying often skips a step you will need later. Be patient with God's process.", "Proverbs 19:2; James 1:4"),
      p("Honour those God sends", "Parents, pastors, teachers and mentors can carry the answer you have been praying for.", "Hebrews 13:17"),
    ],
    words: [w("Instruction", "Training that includes correction."), w("Refuse", "To push away or neglect."), w("Honour", "To treat someone as valuable.")],
    mixup: "Honouring leaders doesn't mean accepting harm or keeping secrets. If someone hurts you or asks you to hide something, tell a safe adult or the police.",
    live: ["Ask someone wise one question about a decision you are facing", "Act this week on advice you have been ignoring", "Thank a person who corrected you"],
    talk: ["Whose voice has the most influence on you?", "What advice did you wish you had taken?"],
    prayer: "Father, give me a teachable heart and wise friends. Amen.",
    check: [
      q("What does it mean to hear instruction in Proverbs?", ["To listen and act on it", "To agree politely", "To collect advice"], "\"Be wise, and refuse it not.\""),
      q("Your mentor says wait before signing that contract. Friends say hurry. You…", ["Slow down, read it and pray", "Sign now to keep the peace", "Ignore everyone"], "\"He that hasteth with his feet sinneth\" (Proverbs 19:2)."),
    ],
  },
  {
    id: "three-days", title: "The Most Important 3 Days", speaker: "David Antwi", service: "kp2", date: null, minutes: null, series: null, theme: "The Lamb", emblem: "cross",
    ref: "John 1:19-29", verse: "Behold the Lamb of God, which taketh away the sin of the world.", link: "https://kharis.org/messages/",
    about: "A Kharis Phase Two message on John the Baptist's witness to Jesus.",
    idea: "John's whole job was to point away from himself and towards the Lamb.",
    setting: "Religious leaders send people to ask John who he is. The next day he sees Jesus walking towards him.",
    points: [
      p("Know who you are not", "John says plainly, \"I am not the Christ.\" Knowing that takes away a lot of pressure.", "John 1:20"),
      p("Know what you are for", "He is a voice, preparing the way. Your life can be a signpost too.", "John 1:23"),
      p("Behold the Lamb", "For centuries lambs were offered for sin. Now God provides the Lamb, for the whole world.", "John 1:29; Exodus 12:13"),
    ],
    words: [w("Behold", "Look, and keep looking."), w("Lamb of God", "The sacrifice God himself provides."), w("Taketh away", "Lifts and carries off, not just covers.")],
    mixup: "Pointing to Jesus doesn't mean thinking you are worthless. John was sure of his calling because he knew whose it was.",
    live: ["Give God the credit for something people praised you for", "Tell someone in one sentence what the Lamb has done for you", "Read Exodus 12 next to John 1"],
    talk: ["Where are you under pressure to be somebody's saviour?", "How did somebody point you to Jesus?"],
    prayer: "Lamb of God, thank you for taking away my sin. Let my life point to you. Amen.",
    check: [
      q("What does John call Jesus in John 1:29?", ["The Lamb of God", "The new Elijah", "The king of Rome"], "\"Behold the Lamb of God, which taketh away the sin of the world.\""),
      q("People praise you after you help at church. How would John answer?", ["Be glad, and point them to Jesus", "Post about it", "Insist you did nothing at all"], "\"He must increase, but I must decrease\" (John 3:30)."),
    ],
  },
];

export const messageById = (id) => MESSAGES.find((m) => m.id === id) ?? null;
export const newestMessage = () => MESSAGES[0];
export const messageDate = (m) => m.date ? new Date(m.date + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "Date not listed";
export const serviceName = (m) => m.service === "kp2" ? "Kharis Phase Two" : "Kharis Church";

/** Kharis Phase Two services, as listed on kharis.org/kp2 when checked in December 2026. */
export const KP2_SOURCE = "https://kharis.org/kp2/";
export const KP2_SERVICES = [
  { place: "London", venue: "Kensington Town Hall, Hornton St, W8 7NX", when: "Sundays, 2:00pm" },
  { place: "Romford", venue: "Marshalls Park Academy, Pettits Ln, RM1 4EH", when: "Sundays, 1:00pm · Tuesdays, 6:30pm" },
  { place: "Birmingham", venue: "Erdington Methodist Church, B23 6TX, and Sutton Coldfield Grammar School for Girls, B73 5PT", when: "Sundays, 1:00pm · Wednesdays, 6:00pm (check which venue)" },
  { place: "Barking", venue: "Greatfields School, IG11 7QG", when: "Sundays, 12:00pm" },
  { place: "Southampton", venue: "Parish Centre, Porchester Rd, Woolston, SO19 2JB", when: "Sundays, 2:00pm" },
  { place: "Peterborough", venue: "Thomas Deacon Academy, Queens Gardens, PE1 2UW", when: "Sundays, 2:00pm" },
];

/** Study progress, kept on this device: { [messageId]: { step, done, live: [index], score } }. */
const KEY = "kairos-messages-v1";
export function readStudy(storage = globalThis.localStorage) { try { const v = JSON.parse(storage.getItem(KEY) ?? "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } }
export function saveStudy(id, patch, storage = globalThis.localStorage) { const all = readStudy(storage); all[id] = { ...all[id], ...patch }; try { storage.setItem(KEY, JSON.stringify(all)); } catch { /* storage is optional */ } return all; }

/** New episodes from the podcast listing that don't have a study yet. */
export function newEpisodes(list, known = MESSAGES) {
  const norm = (s) => String(s).toLowerCase().split("|")[0].replace(/[^a-z0-9]+/g, ""), have = new Set(known.map((m) => norm(m.title)));
  return (Array.isArray(list) ? list : []).filter((e) => e && typeof e.title === "string" && /^https:\/\/podcasts\.apple\.com\//.test(e.link ?? "") && !have.has(norm(e.title)));
}
