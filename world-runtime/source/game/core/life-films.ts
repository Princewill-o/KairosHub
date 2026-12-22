/**
 * Acted scenes for Kairos Life. Every decision has its own: who is there, what they are doing,
 * what one of them says, and the Kharis message it links to. The words people say are ours.
 *
 * One line per scene:  id: [stage, cast, beats, message]
 *   cast   "you:pose+prop mum:pose+prop …"  (everyone else takes the next mark on the stage)
 *   beats  "mum|What she says|you:sad mum:angry"   the last part is what people do while it is said
 */
import type { Act, Film, Place, Rank, Role, Step, V2, V3 } from "./film";
import { messageById } from "../../../../public/kharis-messages.mjs";

/** Everyone who turns up: how they look, how they sound, what they are called. */
const WHO: Record<string, [string, string, string]> = {
  mum: ["pack:ankara-dress", "mum", "Mum"], dad: ["pack:checked-shirt", "dad", "Dad"], gran: ["npc:2@74", "gran", "Gran"], grandad: ["pack:church-elder", "grandad", "Grandad"], brother: ["npc:11@9", "boy", "Your brother"], sister: ["npc:12@9", "girl", "Your sister"],
  boy: ["pack:stripy-tee@9", "boy", "Friend"], girl: ["npc:20@9", "girl", "Friend"], small: ["npc:26@6", "girl", "Little one"], bully: ["npc:17@12", "lad", "Older boy"], lad: ["pack:hoodie-black@17", "lad", "Mate"], lass: ["pack:varsity@17", "lass", "Friend"], mate: ["pack:denim", "lad", "Friend"], friend: ["pack:youth-worker", "lass", "Friend"], man: ["npc:7", "man", "Man"], woman: ["pack:plum-dress", "woman", "Neighbour"],
  pastor: ["pack:pastor", "pastor", "Pastor"], leader: ["pack:kp2-host", "pastor", "Youth leader"], churchmum: ["pack:church-mother", "gran", "Church mother"], kidsteacher: ["pack:kids-teacher", "woman", "Sunday school teacher"], choir: ["pack:choir", "lass", "Choir"], usher: ["pack:usher", "man", "Welcome team"],
  teacher: ["pack:teacher", "woman", "Teacher"], lecturer: ["pack:librarian", "elderman", "Lecturer"], doctor: ["pack:doctor", "lass", "Doctor"], nurse: ["pack:nurse", "woman", "Nurse"], boss: ["pack:businessman", "boss", "Manager"], hr: ["pack:businesswoman", "woman", "HR"], colleague: ["pack:tartan-skirt", "lass", "Colleague"], client: ["pack:turban-smart", "man", "Client"], shopkeeper: ["pack:market-trader", "man", "Shopkeeper"], coach: ["pack:gym", "dad", "Coach"],
  shady: ["pack:hoodie-black", "shady", "Older lad"], stranger: ["pack:camo", "shady", "Stranger"], drunk: ["pack:puffer", "lad", "Bloke"], fire: ["pack:firefighter", "captain", "Firefighter"], police: ["pack:police-officer", "captain", "Officer"], guard: ["pack:camo", "villain", "Officer"], chaplain: ["pack:pastor", "pastor", "Chaplain"], inmate: ["pack:prisoner", "shady", "Prisoner"], inmate2: ["pack:prisoner", "man", "Prisoner"], host: ["pack:photographer", "host", "Presenter"], crew: ["pack:camera-operator", "man", "Camera"], king: ["pack:king", "king", "His Majesty"], landlord: ["pack:tech-founder", "boss", "Landlord"], voice: ["pack:detective", "shady", "Caller"], tutor: ["pack:graduate", "lass", "Tutor"], child: ["npc:14@10", "girl", "Your child"], grandchild: ["npc:12@8", "girl", "Grandchild"], old: ["npc:28@78", "gran", "Your mum"], believer: ["npc:32", "lass", "New believer"], partnerM: ["pack:sunday-best", "dad", ""], partnerF: ["pack:gold-dress", "lass", ""],
};
type Scene = [stage: string, cast: string, beats: string[], message: string];
const S: Record<string, Scene> = {
  // health
  veg: ["home", "you:sit+plate mum:give dad:eat+plate", ["mum|Three more bites, please. They won't bite you back.|you:sad"], "little-things"],
  outdoor: ["park", "you:type+tablet boy:wave+ball girl:leap lad:run", ["boy|Come on! We need one more for football!|boy:cheer you:think"], "little-things"],
  "sport-team": ["playground", "you:think coach:talk lad:leap+ball lass:cheer", ["coach|Trials are at four. You won't know unless you try.|coach:point"], "little-things"],
  sleep: ["bedroom", "you:phone+phone", ["lad|You still up? Watch this one. Last one, I promise.|you:phone"], "instruction"],
  gym: ["street", "you:think coach:wave mate:carry+bag", ["coach|First month's half price. See you Monday?|coach:give"], "little-things"],
  "diet-adult": ["home", "you:phone+phone mate:sit+pizza", ["mate|Third takeaway this week. Same again?|mate:laugh"], "instruction"],
  screening: ["home", "you:read+letter gran:sit", ["gran|It's free, darling. Your uncle left his too long.|gran:point"], "instruction"],
  "chest-pain": ["street", "you:stagger woman:reach", ["woman|You've gone grey. Are you all right?|woman:reach you:stagger"], "instruction"],
  fall: ["home", "you:stagger+cup friend:reach", ["friend|Careful! That was nearly the floor.|friend:reach"], "instruction"],
  vaccine: ["hospital", "you:dread nurse:give+syringe mum:hug", ["nurse|Look at the poster, not at me. Tiny scratch.|nurse:give"], "instruction"],
  cycle: ["street", "you:think friend:give+box lad:run", ["friend|At least wear my helmet. That road's mad in the morning.|friend:give"], "instruction"],
  // spiritual
  "kids-church": ["church", "you:idle kidsteacher:give+bible girl:cheer boy:laugh", ["kidsteacher|Who would like to learn a verse this week?|girl:wave boy:laugh"], "let-the-bible-live"],
  "child-prayer": ["bedroom", "you:sit mum:pray", ["mum|Shall we talk to God before you sleep?|mum:pray"], "christmas-right"],
  "gospel-teen": ["church", "you:think leader:talk+mic lass:worship lad:pray", ["leader|Jesus died for you, and he rose again. Will you trust him?|leader:reach"], "three-days"],
  "child-gospel": ["church", "you:think kidsteacher:give+bible girl:pray", ["kidsteacher|Jesus did this because he loves you. Would you like to follow him?|kidsteacher:love"], "portraits-2"],
  doubt: ["school", "you:think lecturer:taunt lass:laugh lad:shrug", ["lecturer|Faith is for people who would rather not think.|lass:laugh"], "eternally-blessed"],
  baptism: ["church", "you:think pastor:reach choir:clap friend:cheer", ["pastor|Baptisms are next month. Is it time to go public?|friend:cheer"], "deity-of-christ"],
  "small-group": ["cafe", "you:think+cup friend:give+bible mate:wave", ["friend|Wednesday nights. Six of us, a Bible, and too many biscuits.|friend:laugh"], "portraits-1"],
  "serve-team": ["church", "you:think usher:wave churchmum:love", ["usher|We are two people short on the door. Could you help?|usher:give"], "little-things"],
  mentor: ["cafe", "you:idle+cup believer:read+bible", ["believer|I don't know where to start. Would you teach me?|believer:give"], "portraits-1"],
  legacy: ["home", "you:sit grandchild:idle sister:sit", ["grandchild|Can I ask you something? Do you really believe all that? Why?|grandchild:leap"], "three-days"],
  // relationships
  bully: ["playground", "you:dread bully:shove small:cry boy:laugh girl:dread", ["bully|What are you going to do, cry again?|bully:shove small:cry", "small|Please. Stop it.|small:cry you:think"], "portraits-4"],
  "parents-row": ["home", "you:sad mum:angry dad:angry", ["mum|You never listen! Not once!|mum:angry dad:shrug", "dad|Not in front of the children!|dad:angry mum:cry"], "post-tenebras-lux"],
  "friend-group": ["playground", "you:phone+phone lad:laugh+phone lass:laugh+phone boy:sad", ["lad|Oh, that is savage! Everyone's piling in.|lad:laugh lass:laugh"], "portraits-4"],
  "meet-someone": ["hall", "you:idle spouse:wave mate:dance lass:dance", ["spouse|You must be the friend from church. I've heard good things.|spouse:laugh"], "spirit-and-truth"],
  proposal: ["park", "you:bow+ring spouse:idle", ["spouse|You've gone quiet. What are you thinking?|spouse:laugh"], "instruction"],
  "baby-news": ["home", "you:sit spouse:love", ["spouse|Can you imagine this room with a cot in it?|spouse:point"], "christmas-right"],
  "marriage-strain": ["home", "you:phone+phone spouse:sad", ["spouse|We live in the same house. When did we last talk?|spouse:sad"], "post-tenebras-lux"],
  "parent-care": ["home", "you:think old:stagger", ["old|I'm managing. I just can't do the stairs any more.|old:sad"], "little-things"],
  lonely: ["home", "you:sad", ["churchmum|There's a lunch club on Thursdays. We always save a chair.|you:think"], "portraits-4"],
  // money
  "pocket-money": ["home", "you:idle gran:give+money", ["gran|Five pounds! Now, what will you do with it?|gran:give you:leap"], "little-things"],
  "first-job": ["shop", "you:idle shopkeeper:reach woman:carry+shopping", ["shopkeeper|Saturdays, nine till three. Turn up on time and we'll get on.|shopkeeper:point"], "little-things"],
  "student-loan": ["school", "you:read+letter teacher:talk lass:carry+book lad:shrug", ["teacher|University, or an apprenticeship? There's no wrong door here.|teacher:give"], "instruction"],
  tithe: ["church", "you:think+money usher:give churchmum:give+money", ["churchmum|I give first. Then I see how God stretches the rest.|churchmum:love"], "little-things"],
  debt: ["shop", "you:think shopkeeper:give+phone lad:cheer", ["shopkeeper|Nothing to pay today. Sign here and it's yours.|shopkeeper:give"], "instruction"],
  pension: ["office", "you:read+letter hr:talk", ["hr|A little more now makes a big difference at sixty-seven.|hr:point"], "little-things"],
  scam: ["home", "you:phone+phone", ["voice|This is your bank. There's a problem. I need your PIN right now.|you:dread"], "instruction"],
  // work and school
  homework: ["home", "you:think+book boy:wave+ball", ["boy|It's sunny! Just copy mine tomorrow.|boy:leap"], "little-things"],
  exams: ["school", "you:read+book teacher:talk lass:read+book lad:sleep", ["teacher|Three weeks. What you do now, you'll thank yourself for.|teacher:point"], "little-things"],
  "job-offer": ["office", "you:idle boss:reach hr:clap", ["boss|We'd like you to start on Monday. What do you say?|boss:reach"], "instruction"],
  promotion: ["office", "you:think boss:talk colleague:think", ["boss|The job's yours. I'd need you on Sundays, of course.|boss:give"], "spirit-and-truth"],
  "faith-at-work": ["cafe", "you:eat+cup colleague:think+cup", ["colleague|Everyone's stressed except you. What's your secret?|colleague:shrug"], "deity-of-christ"],
  redundancy: ["office", "you:dread hr:sad+letter colleague:cry", ["hr|I'm so sorry. Your role is one of the ones we're losing.|hr:give you:sad"], "post-tenebras-lux"],
  retire: ["office", "you:idle boss:clap colleague:give+cake mate:cheer", ["boss|Forty years! What will we do without you?|colleague:give"], "little-things"],
  // mind
  imaginary: ["bedroom", "you:dread", ["mum|It's only the coat on the door, love. You're safe.|you:think"], "post-tenebras-lux"],
  anxiety: ["street", "you:dread friend:reach", ["friend|You're shaking. How long has it been like this?|friend:hug"], "post-tenebras-lux"],
  comparison: ["bedroom", "you:phone+phone", ["lass|New car, new flat, new me! So blessed!|you:sad"], "portraits-5"],
  burnout: ["office", "you:sad boss:give+letter colleague:type", ["boss|Can you take one more? I know you're busy.|you:sad"], "instruction"],
  grief: ["church", "you:cry pastor:hug churchmum:sad friend:sad", ["pastor|You don't have to be strong today.|pastor:hug"], "post-tenebras-lux"],
  memory: ["home", "you:think spouse:laugh+keys", ["spouse|They were in the fridge this time.|spouse:give"], "instruction"],
  learn: ["school", "you:idle tutor:wave gran:read+book man:think", ["tutor|There's a seat by the window. You're never too old.|tutor:point"], "instruction"],
  // temptations
  "t-shoplift": ["shop", "you:carry+shopping shopkeeper:type woman:think", ["voice|Unexpected item in the bagging area.|you:dread", "lad|It missed four things. Just walk. Nobody saw.|lad:shrug"], "little-things"],
  "t-joyride": ["night", "you:think lad:give+keys mate:laugh car:idle", ["lad|Keys are in it! Five minutes. Don't be soft.|lad:cheer mate:laugh"], "instruction"],
  "t-fight": ["night", "you:dread drunk:shove mate:dread lad:cheer", ["drunk|What are you looking at? Come on, then!|drunk:shove you:stagger"], "instruction"],
  "t-lie": ["home", "you:dread+vase brother:shrug mum:idle", ["mum|What was that noise? Who did this?|mum:angry you:dread"], "spirit-and-truth"],
  "t-steal": ["shop", "you:think boy:give+sweets girl:laugh shopkeeper:type", ["boy|Put it in your pocket. He's not even looking!|boy:laugh"], "little-things"],
  "t-vape": ["playground", "you:think lad:give+vape lass:laugh", ["lad|It's only blueberry. Everyone does it.|lad:give"], "instruction"],
  "t-cheat": ["school", "you:think shady:give+letter lad:think lass:read+book", ["shady|Every answer. Twenty quid. Nobody finds out.|shady:give"], "spirit-and-truth"],
  "t-party": ["night", "you:think lad:cheer+bottle lass:dance+bottle mate:stagger+bottle", ["lad|Saturday's going to be huge. You're coming, yeah?|lad:cheer"], "instruction"],
  "t-porn": ["bedroom", "you:think+phone", ["narrator|Nobody would ever know. That is what it always says.|you:dread"], "portraits-5"],
  "t-relationship": ["park", "you:think spouse:sad", ["spouse|We said we'd wait. It's getting hard to remember why.|spouse:shrug"], "portraits-5"],
  "t-unequal": ["cafe", "you:think stranger:laugh+cup", ["stranger|You actually go to church? That's adorable. So, dinner?|stranger:laugh"], "portraits-2"],
  "t-greed": ["office", "you:type colleague:think boss:walk", ["colleague|Round it up. Everybody does. It's the company's money.|colleague:shrug"], "little-things"],
  "t-affair": ["office", "you:think colleague:love", ["colleague|You're the only one here who really gets me. Drink after work?|colleague:laugh"], "spirit-and-truth"],
  "t-gossip": ["church", "you:think woman:point churchmum:think", ["woman|Have you heard about her? Come here, I'll tell you.|woman:laugh"], "portraits-4"],
  "t-bitterness": ["cafe", "you:angry man:sad", ["man|I was wrong. I'm not asking you to forget. I'm asking you to forgive me.|man:bow"], "three-days"],
  "t-gamble": ["home", "you:phone+phone", ["host|A free twenty pound bet, just for you! What have you got to lose?|you:think"], "instruction"],
  "t-pride": ["church", "you:wave lass:cheer mate:clap churchmum:clap", ["lass|We only come to hear you! You're the best!|lass:cheer"], "three-days"],
  "t-drink-adult": ["home", "you:sad+bottle child:sad", ["child|You said just one.|child:sad"], "instruction"],
  "t-smoke-adult": ["street", "you:sad mate:give", ["mate|You look like you need one of these.|mate:give"], "instruction"],
  "t-revenge": ["cafe", "you:angry+phone friend:dread", ["friend|If you post that, it would finish her. Are you sure?|friend:reach"], "three-days"],
  "t-drugs": ["night", "you:think shady:give+pills lass:dance mate:stagger", ["shady|One won't hurt. Trust me.|shady:give"], "portraits-5"],
  "t-county": ["night", "you:think shady:give+bag stranger:think", ["shady|Three hundred quid. Take the bag, get the train, ask no questions.|shady:give"], "instruction"],
  "t-envy": ["street", "you:sad mate:cheer+keys car:idle", ["mate|Look at her! Drove it off the lot this morning!|mate:cheer"], "portraits-4"],
  "t-lust-media": ["home", "you:sit+tablet mate:laugh", ["mate|You haven't seen it? Everyone has. Put it on.|mate:point"], "portraits-5"],
  "t-skip-church": ["bedroom", "you:sleep", ["friend|Morning! I'm outside with the car. Are you coming?|you:sad"], "spirit-and-truth"],
  "t-anger": ["street", "you:angry drunk:taunt car:idle", ["drunk|Learn to drive, you muppet!|drunk:angry"], "instruction"],
  "t-tax": ["street", "you:think client:give+money", ["client|Cash, no paperwork, and we're both better off.|client:give"], "little-things"],
  "t-occult": ["cafe", "you:think lass:give+cards", ["lass|Pick one. It's only a bit of fun.|lass:laugh"], "portraits-2"],
  "t-laziness": ["office", "you:sleep colleague:type boss:think", ["colleague|I finished your half again. Are you all right?|colleague:sad"], "little-things"],
  "t-lottery": ["shop", "you:think+money shopkeeper:give woman:cheer", ["shopkeeper|One hundred million tonight! How many shall I do you?|shopkeeper:cheer"], "little-things"],
  "t-compromise": ["office", "you:dread boss:angry client:idle", ["boss|Just tell him it's ready. We'll sort it out later.|boss:point"], "spirit-and-truth"],
  // prison
  "p-chapel": ["cell", "you:think chaplain:give+bible inmate2:pray", ["chaplain|Thursday nights. Nobody checks what you did. Come and read.|chaplain:give"], "post-tenebras-lux"],
  "p-education": ["cell", "you:think teacher:give+book inmate2:read+book", ["teacher|You could walk out of here with a qualification.|teacher:point"], "instruction"],
  "p-gang": ["cell", "you:dread inmate:taunt inmate2:think", ["inmate|You need friends in here. We look after our own. For a price.|inmate:shove"], "instruction"],
  "p-release": ["cell", "you:read+letter", ["mum|We miss you. Please write and tell us how you really are.|you:cry"], "christmas-right"],
  // issues
  "i-fever": ["bedroom", "you:sleep mum:dread dad:phone+phone", ["mum|That's a real fever. Do we wait, or do we ring?|mum:cry"], "instruction"],
  "i-jabs": ["hospital", "you:idle mum:carry nurse:give+letter", ["nurse|Shall I book you in for Tuesday?|nurse:give"], "instruction"],
  "i-dedication": ["church", "you:idle mum:carry+baby dad:pray pastor:worship", ["pastor|Lord, we place this child in your hands.|pastor:worship"], "christmas-right"],
  "i-sleepless": ["home", "you:cry mum:sleep dad:stagger", ["dad|I put the kettle in the washing machine.|dad:sad"], "portraits-4"],
  "i-broken-arm": ["playground", "you:cry girl:dread teacher:run", ["girl|Your arm looks funny. I'm getting somebody!|girl:dread"], "instruction"],
  "i-parents-split": ["home", "you:cry mum:sad dad:sad", ["dad|This isn't your fault. We both love you. That won't change.|dad:sad mum:cry"], "post-tenebras-lux"],
  "i-mocked": ["school", "you:sad lad:laugh lass:laugh boy:point", ["lad|You go to church? On purpose?|lad:laugh lass:laugh"], "deity-of-christ"],
  "i-grades": ["school", "you:sad+letter teacher:talk", ["teacher|This isn't the end of anything. But we need a plan.|teacher:give"], "instruction"],
  "i-new-school": ["playground", "you:dread girl:sit boy:run+ball lass:laugh", ["girl|Nobody's sat here before.|girl:shrug"], "portraits-4"],
  "i-asthma": ["playground", "you:stagger boy:run girl:reach", ["girl|You're making a whistling noise. Sit down!|girl:reach"], "instruction"],
  "i-screen": ["playground", "you:think boy:phone+phone girl:phone+phone lad:laugh+phone", ["boy|You haven't got one? No limits on mine!|boy:cheer"], "instruction"],
  "i-stranger": ["bedroom", "you:phone+phone", ["voice|You seem really grown up. Don't tell your parents about me, all right?|you:dread"], "instruction"],
  "i-sibling": ["home", "you:angry sister:angry brother:shrug", ["sister|I'm not talking to you. And I'm still not talking to you!|sister:angry"], "three-days"],
  "i-lonely-teen": ["playground", "you:sad lass:laugh lad:laugh girl:cheer", ["lad|Oh. We sort of filled the table.|lad:shrug"], "portraits-4"],
  "i-rent": ["home", "you:read+letter landlord:shrug", ["landlord|Another hundred and fifty from the first. That's the market.|landlord:shrug"], "little-things"],
  "i-sacked": ["office", "you:dread hr:give+letter boss:think", ["hr|Before we decide, is there anything you want to tell us?|hr:idle"], "spirit-and-truth"],
  "i-illness-scare": ["hospital", "you:dread doctor:talk", ["doctor|You did the right thing coming. Let's have a look.|doctor:reach"], "instruction"],
  "i-burnout": ["office", "you:stagger boss:talk colleague:dread client:think", ["colleague|Stop the meeting. Something's wrong.|colleague:reach you:dread"], "post-tenebras-lux"],
  "i-persecuted": ["office", "you:dread boss:angry colleague:think", ["boss|No more Jesus talk in this office. Is that clear?|boss:point"], "deity-of-christ"],
  "i-prodigal": ["home", "you:sad child:shrug spouse:cry", ["child|I don't believe it any more. I'm not coming on Sunday.|child:shrug"], "christmas-right"],
  "i-loss": ["church", "you:cry friend:cry pastor:pray choir:sad", ["pastor|We grieve. But we do not grieve without hope.|pastor:worship"], "post-tenebras-lux"],
  "i-retire-money": ["home", "you:read+letter spouse:think", ["spouse|It's less than we planned. We've lived on less.|spouse:hug"], "little-things"],
  "i-hospital": ["hospital", "you:sad nurse:give+cup churchmum:love", ["nurse|Two more days of the drip. No arguing, please.|nurse:point"], "instruction"],
  "i-dementia-fear": ["home", "you:think grandchild:sad", ["grandchild|It's me. You know my name, don't you?|grandchild:reach you:dread"], "eternally-blessed"],
  "i-doubt-old": ["church", "you:pray churchmum:pray", ["churchmum|I had two years like that once. I kept turning up. So did he.|churchmum:hug"], "portraits-1"],
  "i-debt": ["home", "you:read+letter spouse:dread", ["spouse|There's another one. It's red this time.|spouse:give"], "instruction"],
  "i-homeless-friend": ["street", "you:think mate:sad+bag", ["mate|They changed the locks. I've got one bag and nowhere to go.|mate:cry"], "portraits-4"],
  "i-infertility": ["home", "you:sad spouse:cry", ["spouse|Everyone keeps telling us it will happen.|spouse:cry"], "post-tenebras-lux"],
  "i-cancer-parent": ["hospital", "you:cry old:sit doctor:sad", ["old|Come here. I'm still me. Sit with me.|old:reach"], "post-tenebras-lux"],
  "i-cyberbully": ["bedroom", "you:dread+phone", ["voice|Nobody here even likes you.|you:cry"], "christmas-right"],
  "i-exam-fail": ["school", "you:cry+letter lass:cheer lad:cheer teacher:reach", ["teacher|One exam. You can sit it again in the autumn.|teacher:hug"], "post-tenebras-lux"],
  "i-church-hurt": ["church", "you:sad woman:shrug friend:reach", ["friend|What she said to you was wrong. Please don't go alone.|friend:hug"], "portraits-4"],
  "i-redundant-mid": ["school", "you:dread tutor:wave lad:type lass:type", ["tutor|Half of this class are starting again. You're in good company.|tutor:give"], "instruction"],
  "i-scam": ["home", "you:phone+phone child:dread", ["voice|Move your savings to the safe account now, before they are gone.|you:dread child:reach"], "instruction"],
  "i-lonely-old": ["home", "you:sit", ["friend|Knock knock! It's only me, from church. I've brought soup.|you:think"], "portraits-4"],
  "i-addiction-friend": ["cafe", "you:think mate:cry", ["mate|I can't stop. I've tried on my own and I can't stop.|mate:cry"], "portraits-4"],
  // more of life
  "e-volunteer": ["street", "you:idle friend:carry+box man:carry+box gran:love", ["friend|Forty parcels, one driver. Have you got a Saturday?|friend:give"], "portraits-4"],
  "e-neighbour": ["street", "you:idle woman:carry+box child:sad+box man:stagger+box", ["woman|Hello! Sorry about the noise. We don't know anybody yet.|woman:wave"], "portraits-4"],
  "e-housing": ["home", "you:read+letter landlord:shrug", ["landlord|I've had to put it up. Quite a lot, I'm afraid.|landlord:give"], "little-things"],
  "e-side-hustle": ["cafe", "you:think+cup mate:cheer", ["mate|Work weekends and you'd double your money. Every weekend.|mate:point"], "spirit-and-truth"],
  "e-uni": ["school", "you:read+letter teacher:clap lass:leap lad:hug", ["teacher|Well done. Now, what next?|teacher:point"], "instruction"],
  "e-wedding": ["park", "you:bow+ring spouse:love", ["spouse|Everyone keeps asking me when. What should I tell them?|spouse:laugh"], "spirit-and-truth"],
  "e-baby": ["home", "you:sit spouse:love", ["spouse|We could wait until we're ready. Is anybody ever ready?|spouse:laugh"], "christmas-right"],
  "e-friend-crisis": ["night", "you:phone+phone mate:cry", ["mate|I'm sorry, I know it's three in the morning. I didn't know who else to ring.|mate:cry"], "post-tenebras-lux"],
  "e-promotion-lie": ["office", "you:dread boss:clap colleague:sad", ["boss|Brilliant idea of yours! This is why we hired you!|boss:cheer colleague:sad"], "little-things"],
  "e-hobby": ["school", "you:idle tutor:dance+guitar gran:clap lad:leap", ["tutor|Beginners only! Nobody here can do it yet.|tutor:cheer"], "instruction"],
  "e-loan": ["cafe", "you:think man:bow", ["man|A thousand would get me through. I hate asking.|man:sad"], "portraits-4"],
  "e-moving": ["office", "you:read+letter boss:reach", ["boss|More money, new city. I need an answer by Friday.|boss:reach"], "spirit-and-truth"],
  "e-elder-church": ["church", "you:sit lass:wave lad:wave", ["lass|Would you pray with us? None of us really know how.|lass:reach"], "little-things"],
  "e-school-preach": ["school", "you:think teacher:talk lad:laugh lass:think", ["teacher|So, what do you believe about Jesus? Anybody?|teacher:point"], "portraits-2"],
  "e-online-fame": ["street", "you:phone+phone lad:cheer+phone lass:leap+phone", ["lad|Two million! You've got two million views!|lad:leap"], "three-days"],
  "e-sabbath": ["office", "you:type colleague:wave+bag", ["colleague|It's Saturday. Again. Do you ever stop?|colleague:shrug"], "instruction"],
  // once in a lifetime
  "r-healing": ["hospital", "you:worship doctor:shrug+letter churchmum:worship pastor:pray", ["doctor|I've checked the scan twice. It isn't there any more.|churchmum:cheer"], "deity-of-christ"],
  "r-twins": ["hospital", "you:cheer spouse:love nurse:point", ["nurse|There's one heartbeat. And there is the other one!|spouse:cheer you:leap"], "christmas-right"],
  "r-lightning": ["hospital", "you:stagger doctor:think nurse:clap", ["doctor|Struck by lightning, and you walked out of it. Somebody was watching over you.|doctor:shrug"], "post-tenebras-lux"],
  "r-tv": ["street", "you:idle host:talk+mic crew:reach+camera lass:wave", ["host|We're rolling! So tell us, what gets you out of bed?|host:reach"], "deity-of-christ"],
  "r-royal": ["hall", "you:bow king:give+trophy mum:clap mate:cheer", ["king|On behalf of the whole city, thank you.|king:give"], "three-days"],
  "r-lost-sibling": ["cafe", "you:think man:wave", ["man|I nearly didn't come in. I think I'm your brother.|man:laugh"], "christmas-right"],
  "r-fire": ["night", "you:cry child:cry fire:reach woman:hug", ["fire|Everyone's out. That's what matters. Come away from it now.|fire:reach"], "post-tenebras-lux"],
  "r-prodigy": ["school", "you:idle teacher:cheer lass:clap", ["teacher|Who taught you that? Play it again!|teacher:clap"], "little-things"],
  "r-revival": ["church", "you:worship lass:cry lad:worship mate:pray choir:worship", ["lass|I want what you've got. I want Jesus.|lass:cry"], "spirit-and-truth"],
  persecution: ["street", "you:pray+bible guard:point stranger:angry drunk:angry friend:dread", ["guard|Deny his name, and you can walk away.|guard:angry"], "deity-of-christ"],
  excuse: ["street", "you:wave+bible mate:shrug", ["mate|I don't know. Sundays are hard for me.|mate:shrug"], "portraits-2"],
};
/** When a decision has no scene of its own: a sensible one for its kind. */
const OTHER: Record<string, Scene> = {
  temptation: ["night", "you:think lad:give mate:laugh", ["lad|Come on. Nobody's going to know.|lad:shrug"], "portraits-5"], health: ["hospital", "you:think doctor:talk+letter nurse:idle", ["doctor|Tell me what's been going on.|doctor:idle"], "instruction"], spiritual: ["church", "you:pray pastor:talk churchmum:worship", ["pastor|Take your time. God isn't in a hurry.|pastor:reach"], "portraits-1"], work: ["office", "you:think boss:talk colleague:type", ["boss|Have a think. Then tell me what you want to do.|boss:shrug"], "little-things"], school: ["school", "you:think teacher:talk lass:read+book", ["teacher|Have a think about it.|teacher:shrug"], "little-things"], mind: ["park", "you:sad friend:hug", ["friend|You don't have to carry it by yourself.|friend:hug"], "post-tenebras-lux"], money: ["home", "you:read+letter friend:think", ["friend|What does wisdom look like here?|friend:shrug"], "instruction"], relationships: ["cafe", "you:think friend:talk+cup", ["friend|What are you going to do?|friend:shrug"], "portraits-4"], evangelism: ["street", "you:wave+bible mate:shrug", ["mate|I don't know. Sundays are hard for me.|mate:shrug"], "portraits-2"],
};
/** The question each message puts to a decision. Written for the game from the passage; not the preacher's words. */
export const ASKS: Record<string, string> = {
  "christmas-right": "God came all the way to you, and he calls you his child. Which choice fits that?", "portraits-5": "You become like what you look at. What will this choice do to you over time?", "portraits-4": "Christ makes one family out of strangers. Who here needs you to act like it?", "portraits-3": "You can hear the truth every week and still miss it. What do you already know is right?", "portraits-2": "Whom do you say that Jesus is? Your answer shows in what you do next.",
  "portraits-1": "A moment with God is good. A life with God is better. Which choice builds the life?", "spirit-and-truth": "God wants what is true, even when nobody is watching. What would be true here?", "post-tenebras-lux": "Darkness is a season, and with Jesus it is not the ending. What would hope do now?", "let-the-bible-live": "The word of God is alive. What does it say about this?", "eternally-blessed": "Faith stands on what God really did. What can you stand on here?",
  "deity-of-christ": "If Jesus is Lord of everything, he is Lord of this moment too. What does honouring him look like?", "little-things": "Nobody may ever notice this. God trains people in small places. What does faithful look like?", instruction: "Wise people can be taught. What have you already been told about this?", "three-days": "The Lamb of God takes away sin. How do you treat people when you have been forgiven that much?",
};
const CLOSING = " The closer you walk with God, the harder the pull.";
const STAGE: Record<string, Place> = { night: "alley", cell: "alley" };
const SIT = /^(sit|sleep)$/;
const row = (id: string, who: string[], n: number, area: Rank["area"], face: V2, pose = "idle", h?: number, rows = false): Rank => ({ id, who, n, area, face, pose, rows, ...(h ? { h } : {}) });
/** The people and animals who fill each place. */
const FILL: Partial<Record<string, { ranks?: Rank[]; cast?: Role[]; acts?: Act[] }>> = {
  street: { ranks: [row("crowd", ["npc:41", "npc:46", "npc:52", "npc:57@70"], 10, [-6.4, -3.3, 6.4, -2.3], [0, 4])], cast: [{ id: "w1", who: "npc:63", at: [-7, -1.6], face: [8, -1.6] }, { id: "w2", who: "npc:68", at: [7.6, -1.1], face: [-8, -1.1] }, { id: "dog", who: "animal:dog", at: [-7.7, -1.2], face: [8, -1.2] }, { id: "p1", who: "animal:pigeon", at: [2.7, 1.5], face: [0, 2], pose: "eat" }, { id: "p2", who: "animal:pigeon", at: [-2.8, 1.7], face: [2, 1], pose: "eat" }, { id: "p3", who: "animal:pigeon", at: [3.3, 1.1], face: [0, 0] }], acts: [{ who: "w1", to: [7, -1.6] }, { who: "dog", to: [6.2, -1.2] }, { who: "w2", to: [-7, -1.1], wait: 1 }] },
  park: { ranks: [row("crowd", ["npc:44", "npc:49@9", "npc:71"], 7, [-6, -4.6, 6, -3.4], [0, 4])], cast: [{ id: "duck", who: "animal:duck", at: [-3, 1.3], face: [1, 2], pose: "walk" }, { id: "duck2", who: "animal:duck", at: [-3.5, 0.9], face: [1, 2], pose: "walk" }, { id: "sq", who: "animal:squirrel", at: [2.9, 0.2], face: [0, 1], h: 1.5 }, { id: "dog", who: "animal:dog", at: [4.4, -1.6], face: [0, 0], pose: "run" }], acts: [{ who: "duck", to: [-1.6, 2.2] }, { who: "duck2", to: [-2.1, 2] }, { who: "dog", to: [-5, -2.2], run: true }] },
  playground: { ranks: [row("crowd", ["npc:53@8", "npc:58@10", "npc:62@7", "npc:67@11"], 13, [-5.4, -5.4, 5.4, -3.1], [0, 4], "cheer")], cast: [{ id: "p1", who: "animal:pigeon", at: [3, 1.6], face: [0, 2], pose: "eat" }, { id: "sq", who: "animal:squirrel", at: [-3.2, 1.3], face: [0, 1], h: 1.5 }] },
  shop: { ranks: [row("crowd", ["npc:43", "npc:56", "npc:61@68"], 5, [-4.4, -2.5, 1.2, -1.8], [0, -4])] }, cafe: { ranks: [row("crowd", ["npc:45", "npc:51", "npc:59", "npc:66"], 7, [-3.6, -2.2, 3.6, -1.5], [0, 2])] },
  church: { ranks: [row("crowd", ["pack:sunday-best", "pack:church-mother", "npc:47", "pack:agbada", "npc:55@9", "pack:gospel-singer"], 16, [-3.6, -1.6, 3.6, -0.7], [0, 5], "worship")] }, school: { ranks: [row("crowd", ["npc:53@15", "npc:58@15", "npc:64@15", "npc:69@15"], 9, [-3.2, -1.9, 3.2, -1], [0, 4])] },
  office: { ranks: [row("crowd", ["npc:48", "npc:54", "npc:60"], 6, [-3.4, -2, 3.4, -1.6], [0, 4])] }, hospital: { ranks: [row("crowd", ["pack:nurse", "npc:57@70", "npc:65"], 4, [-3.2, -1.7, 3.4, -1.3], [0, 4])] },
  home: { cast: [{ id: "cat", who: "animal:cat", at: [2.5, 1.2], face: [0, 0.6], pose: "sit" }] }, bedroom: { cast: [{ id: "cat", who: "animal:puppy", at: [1.9, 1.2], face: [0, 0.6], pose: "sit", h: 1.1 }] },
  night: { ranks: [row("crowd", ["npc:46@19", "npc:52@20", "pack:hoodie-black@18", "pack:skater@17"], 9, [-3.8, -2, 3.8, -1.2], [0, 3])], cast: [{ id: "cat", who: "animal:cat", at: [3.2, 1.1], face: [0, 1], pose: "sit" }] }, cell: { ranks: [row("crowd", ["pack:prisoner"], 6, [-3.4, -1.9, 3.4, -1.3], [0, 4])] },
  hall: { ranks: [row("crowd", ["pack:gold-dress", "pack:wedding-suit", "pack:plum-dress", "pack:kente", "pack:sari", "pack:businessman"], 20, [-6, -3.4, 6, -1.8], [0, 3], "clap")] },
};
const MARKS: V2[] = [[-0.85, 0.35], [-2.05, -0.35], [2.25, -0.25], [-3.05, 0.55], [3.2, 0.5]], YOU: V2 = [0.75, 0.7];
const front = (x: number, z: number, side: number, d: number, y: number) => ({ cam: [[x + side, y + 0.3, z + d], [x, y, z]] as [V3, V3], front: [side, d, y] as [number, number, number] });
export interface LifeEvent { id: string; title?: string; text?: string; category: string }
export const sceneFor = (e: LifeEvent): Scene => S[e.id] ?? OTHER[e.category] ?? OTHER.relationships;
/** Which message a decision links to. */
export const messageFor = (e: LifeEvent) => messageById(sceneFor(e)[3]);
export const spokenText = (text = "") => text.replace(CLOSING, "").trim();
const parseActs = (s = ""): Act[] => s.split(" ").filter(Boolean).map((x) => { const [who, play] = x.split(":"); return { who, play }; });
export function lifeFilmFor(e: LifeEvent, age = 25, sex: string = "male"): Film {
  const [stage, castLine, beats, message] = sceneFor(e), place = STAGE[stage] ?? (stage as Place), child = age < 13, fill = FILL[stage] ?? {}, m = messageById(message), narrow = ["home", "bedroom", "cafe", "hospital", "office"].includes(place);
  const cast: Role[] = []; let k = 0;
  for (const word of castLine.split(" ")) {
    const [, id, pose = "idle", prop] = /^([a-zA-Z0-9]+)(?::([a-z]+))?(?:\+([a-z]+))?$/.exec(word)!;
    if (id === "you") { cast.push({ id, who: "you", at: YOU, face: castLine.includes(" ") ? MARKS[0] : [0.4, 4], pose, prop, name: "You" }); continue; }
    if (id === "car") { cast.push({ id, who: "car:#d0483e", at: [3.4, -1.1], face: [-4, -0.4] }); continue; }
    const w = WHO[id === "spouse" ? (sex === "female" ? "partnerM" : "partnerF") : id], at = MARKS[k++];
    cast.push({ id, who: w[0], voice: w[1], name: w[2] || "Your partner", at, face: "you", pose, prop, ...(/^(mum|dad|gran|grandad|brother|sister|child|grandchild|old)$/.test(id) ? { kin: true } : {}) });
  }
  // Voices from off stage: a phone call, a message, someone at the door.
  for (const b of beats) { const who = b.split("|")[0]; if (who !== "narrator" && !cast.some((c) => c.id === who)) { const w = WHO[who]; cast.push({ id: who, who: w[0], voice: w[1], name: w[2], at: [0, 60] }); } }
  for (const c of fill.cast ?? []) if (!cast.some((x) => x.id === c.id)) cast.push(c);
  const lead = cast.find((c) => c.who !== "you" && c.at === MARKS[0]), walksIn = lead && !SIT.test(lead.pose ?? "") && !["home", "bedroom"].includes(place);
  if (lead && walksIn) lead.at = [-3.3, 0.9];
  const y = 1.24, head = child ? 1.0 : y, reach = narrow ? 5.6 : 7, steps: Step[] = [];
  steps.push({ ...(e.text ? { say: ["narrator", spokenText(e.text)] as [string, string] } : {}), cam: [[2.9, 2.5, reach + 0.6], [-0.1, 0.95, 0]], to: [[1.7, 2, reach - 0.5], [-0.05, 1, 0.1]], acts: [...(walksIn ? [{ who: lead!.id, to: MARKS[0], then: lead!.pose, face: "you" } as Act] : []), ...(fill.acts ?? [])], hold: 2.6, ...(e.id === "r-lightning" ? { fx: [{ kind: "flash" as const, wait: 0.4 }] } : e.id === "t-skip-church" ? { fx: [{ kind: "rain" as const, at: [0, 0, -4] as V3 }] } : {}) });
  beats.forEach((b, i) => { const [who, text, does] = b.split("|"), c = cast.find((x) => x.id === who), off = !c || c.at[1] > 50, at = off ? YOU : c === lead ? MARKS[0] : c!.at, small = /@(\d+)$/.exec(c?.who ?? ""), low = small && Number(small[1]) < 13; steps.push({ say: [who, text], ...front(at[0], at[1], i % 2 ? -1 : 1, 2.9, off ? head : low ? 1.0 : y), acts: parseActs(does) }); });
  if (m) { steps.push({ say: ["narrator", `You remember the message, ${m.title.replace(/: Part (\d)/, ", part $1")}.`], recall: true, ...front(YOU[0], YOU[1], 1, 2.9, head), acts: [{ who: "you", play: "think", face: [0.1, 5] }], fx: [{ kind: "sparks", at: [YOU[0], 1.3, YOU[1]] }], hold: 4 }); steps.push({ say: ["narrator", ASKS[message]], recall: true, ...front(YOU[0], YOU[1], -1, 2.6, head) }); }
  return { id: `life-${e.id}`, title: e.title ?? "A decision", place, message, cast, ranks: fill.ranks, steps, mood: ["alley", "bedroom"].includes(place) ? "night" : ["home", "church", "hall"].includes(place) ? "warm" : ["hospital"].includes(place) ? "cold" : "day" };
}
export const LIFE_SCENES = Object.keys(S);
