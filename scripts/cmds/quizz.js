const GK_QUESTIONS = [
  { id: "gk_01", bn: "বাংলাদেশের জাতীয় ফুল কোনটি?", options: ["Water Lily", "Rose", "Sunflower"], answerIndex: 0 },
  { id: "gk_02", bn: "পৃথিবীর বৃহত্তম মহাসাগর কোনটি?", options: ["Atlantic Ocean", "Indian Ocean", "Pacific Ocean"], answerIndex: 2 },
  { id: "gk_03", bn: "সৌরজগতের সবচেয়ে বড় গ্রহ কোনটি?", options: ["Jupiter", "Saturn", "Neptune"], answerIndex: 0 },
  { id: "gk_04", bn: "জাপানের রাজধানীর নাম কী?", options: ["Osaka", "Kyoto", "Tokyo"], answerIndex: 2 },
  { id: "gk_05", bn: "পৃথিবীর বায়ুমণ্ডলে কোন গ্যাস সবচেয়ে বেশি পরিমাণে আছে?", options: ["Oxygen", "Nitrogen", "Carbon Dioxide"], answerIndex: 1 },
  { id: "gk_06", bn: "পৃথিবীতে মোট কয়টি মহাদেশ রয়েছে?", options: ["Five", "Six", "Seven"], answerIndex: 2 },
  { id: "gk_07", bn: "মানবদেহের সবচেয়ে বড় অঙ্গ কোনটি?", options: ["Liver", "Skin", "Heart"], answerIndex: 1 },
  { id: "gk_08", bn: "মিশরের পিরামিড কোন নদীর তীরে অবস্থিত?", options: ["Nile River", "Tigris River", "Amazon River"], answerIndex: 0 },
  { id: "gk_09", bn: "আলোর গতি শূন্যস্থানে আনুমানিক কত?", options: ["300,000 km/s", "150,000 km/s", "30,000 km/s"], answerIndex: 0 },
  { id: "gk_10", bn: "কোন ধাতুটি সাধারণ তাপমাত্রায় তরল অবস্থায় থাকে?", options: ["Iron", "Mercury", "Aluminum"], answerIndex: 1 },
  { id: "gk_11", bn: "পৃথিবীর দীর্ঘতম স্থলজ নদী কোনটি?", options: ["Amazon", "Nile", "Yangtze"], answerIndex: 1 },
  { id: "gk_12", bn: "কানাডার রাজধানীর নাম কী?", options: ["Toronto", "Vancouver", "Ottawa"], answerIndex: 2 },
  { id: "gk_13", bn: "কোন গ্রহকে 'লাল গ্রহ' বলা হয়?", options: ["Mars", "Venus", "Mercury"], answerIndex: 0 },
  { id: "gk_14", bn: "উদ্ভিদের খাদ্য তৈরির প্রক্রিয়াকে কী বলে?", options: ["Respiration", "Photosynthesis", "Transpiration"], answerIndex: 1 },
  { id: "gk_15", bn: "অস্ট্রেলিয়ার রাজধানীর নাম কী?", options: ["Sydney", "Melbourne", "Canberra"], answerIndex: 2 },
  { id: "gk_16", bn: "বিশ্বের ক্ষুদ্রতম দেশ কোনটি?", options: ["Monaco", "Vatican City", "San Marino"], answerIndex: 1 },
  { id: "gk_17", bn: "মৌমাছি পালন বিদ্যাকে কী বলা হয়?", options: ["Apiculture", "Sericulture", "Horticulture"], answerIndex: 0 },
  { id: "gk_18", bn: "কোন ভিটামিনের অভাবে রাতকানা রোগ হয়?", options: ["Vitamin C", "Vitamin D", "Vitamin A"], answerIndex: 2 },
  { id: "gk_19", bn: "পৃথিবীর সবচেয়ে উঁচু পর্বতশৃঙ্গ কোনটি?", options: ["K2", "Mount Everest", "Kangchenjunga"], answerIndex: 1 },
  { id: "gk_20", bn: "কোন দেশকে 'উদীয়মান সূর্যের দেশ' বলা হয়?", options: ["South Korea", "Japan", "Thailand"], answerIndex: 1 },
  { id: "gk_21", bn: "স্বর্ণের রাসায়নিক প্রতীক কী?", options: ["Au", "Ag", "Gd"], answerIndex: 0 },
  { id: "gk_22", bn: "ব্রাজিলের প্রধান সরকারি ভাষা কী?", options: ["Spanish", "Portuguese", "French"], answerIndex: 1 },
  { id: "gk_23", bn: "কোন যন্ত্রের সাহায্যে ভূমিকম্পের তীব্রতা মাপা হয়?", options: ["Barometer", "Seismograph", "Hygrometer"], answerIndex: 1 },
  { id: "gk_24", bn: "পৃথিবীর বৃহত্তম মরুভূমি কোনটি?", options: ["Gobi Desert", "Kalahari Desert", "Sahara Desert"], answerIndex: 2 },
  { id: "gk_25", bn: "রক্তের কোন কণিকা রোগ প্রতিরোধে সাহায্য করে?", options: ["White Blood Cells", "Red Blood Cells", "Platelets"], answerIndex: 0 },
  { id: "gk_26", bn: "সুইজারল্যান্ডের রাজধানীর নাম কী?", options: ["Zurich", "Geneva", "Bern"], answerIndex: 2 },
  { id: "gk_27", bn: "কোন মহাদেশে কোনো স্থায়ী মরুভূমি নেই?", options: ["Europe", "South America", "Africa"], answerIndex: 0 },
  { id: "gk_28", bn: "পানির রাসায়নিক সংকেত কী?", options: ["H2O2", "H2O", "CO2"], answerIndex: 1 },
  { id: "gk_29", bn: "নিউটনের কোন গতিসূত্রকে জাড্যের সূত্র বলা হয়?", options: ["First Law", "Second Law", "Third Law"], answerIndex: 0 },
  { id: "gk_30", bn: "দক্ষিণ আমেরিকার বৃহত্তম দেশ কোনটি?", options: ["Argentina", "Peru", "Brazil"], answerIndex: 2 },
  { id: "gk_31", bn: "বাংলাদেশের জাতীয় পশু কোনটি?", options: ["Royal Bengal Tiger", "Elephant", " spotted Deer"], answerIndex: 0 },
  { id: "gk_32", bn: "বাংলাদেশের জাতীয় পাখি কোনটি?", options: ["Peacock", "Magpie Robin (Doyel)", "Kingfisher"], answerIndex: 1 },
  { id: "gk_33", bn: "বাংলাদেশের জাতীয় ফল কোনটি?", options: ["Mango", "Jackfruit", "Guava"], answerIndex: 1 },
  { id: "gk_34", bn: "বাংলাদেশের জাতীয় মাছ কোনটি?", options: ["Hilsa (Ilish)", "Rohu", "Catla"], answerIndex: 0 },
  { id: "gk_35", bn: "বিশ্বের দীর্ঘতম পর্বতমালা কোনটি?", options: ["Himalayas", "Andes", "Rockies"], answerIndex: 1 },
  { id: "gk_36", bn: "সূর্যের সবচেয়ে কাছের গ্রহ কোনটি?", options: ["Venus", "Mercury", "Mars"], answerIndex: 1 },
  { id: "gk_37", bn: "মানবদেহের স্বাভাবিক তাপমাত্রা ফারেনহাইটে কত?", options: ["98.6°F", "96.4°F", "100.2°F"], answerIndex: 0 },
  { id: "gk_38", bn: "কোন গ্যাস গাছপালা শালোকসংশ্লেষণে গ্রহণ করে?", options: ["Oxygen", "Carbon Dioxide", "Nitrogen"], answerIndex: 1 },
  { id: "gk_39", bn: "মিশরের মুদ্রার নাম কী?", options: ["Egyptian Pound", "Dirham", "Riyal"], answerIndex: 0 },
  { id: "gk_40", bn: "বিশ্বের গভীরতম খাত কোনটি?", options: ["Tonga Trench", "Mariana Trench", "Java Trench"], answerIndex: 1 },
  { id: "gk_41", bn: "রক্তের কোন গ্রুপকে 'সর্বজনীন দাতা' বলা হয়?", options: ["AB+", "O Negative", "A Positive"], answerIndex: 1 },
  { id: "gk_42", bn: "বিদ্যুৎ প্রবাহ মাপার একক কী?", options: ["Volt", "Ohm", "Ampere"], answerIndex: 2 },
  { id: "gk_43", bn: "কোন প্রাণী সবচেয়ে দ্রুত দৌড়াতে পারে?", options: ["Cheetah", "Lion", "Greyhound"], answerIndex: 0 },
  { id: "gk_44", bn: "আন্তর্জাতিক নারী দিবস কবে পালিত হয়?", options: ["8 March", "1 May", "21 February"], answerIndex: 0 },
  { id: "gk_45", bn: "তাজমহল কোন শহরে অবস্থিত?", options: ["Delhi", "Agra", "Jaipur"], answerIndex: 1 },
  { id: "gk_46", bn: "বাতাসের চাপ মাপার যন্ত্রের নাম কী?", options: ["Thermometer", "Barometer", "Anemometer"], answerIndex: 1 },
  { id: "gk_47", bn: "পৃথিবীর একমাত্র প্রাকৃতিক উপগ্রহ কোনটি?", options: ["Phobos", "Titan", "Moon"], answerIndex: 2 },
  { id: "gk_48", bn: "কোন ভিটামিনের অভাবে স্কার্ভি রোগ হয়?", options: ["Vitamin A", "Vitamin B12", "Vitamin C"], answerIndex: 2 },
  { id: "gk_49", bn: "ব্রিটিশ সাম্রাজ্যে কখনো সূর্য অস্ত যেত না—এটি কোন সাম্রাজ্যের সম্পর্কে বলা হতো?", options: ["Roman Empire", "British Empire", "Ottoman Empire"], answerIndex: 1 },
  { id: "gk_50", bn: "আন্তর্জাতিক মাতৃভাষা দিবস কবে পালিত হয়?", options: ["21 February", "16 December", "26 March"], answerIndex: 0 }
];

const ANIME_QUESTIONS = [
  { id: "an_01", en: "In Attack on Titan, what is the name of Eren Yeager's first Titan form?", bn: "অ্যাটাক অন টাইটানে এরেন ইয়েগারের প্রথম টাইটান ফর্মের নাম কী?", options: ["Colossal Titan", "Attack Titan", "Armored Titan"], answerIndex: 1 },
  { id: "an_02", en: "What is the name of the swordsman who wants to be World's Strongest Swordsman in One Piece?", bn: "ওয়ান পিসে বিশ্বের সেরা সোর্ডসম্যান হতে চাওয়া চরিত্রটির নাম কী?", options: ["Roronoa Zoro", "Sanji Vinsmoke", "Shanks"], answerIndex: 0 },
  { id: "an_03", en: "In Demon Slayer, which Breathing Style does Tanjiro use alongside Hinokami Kagura?", bn: "ডেমন স্লেয়ারে হিনোকামি কাগুরার পাশাপাশি তানজিরো কোন ব্রিদিং স্টাইল ব্যবহার করে?", options: ["Thunder Breathing", "Wind Breathing", "Water Breathing"], answerIndex: 2 },
  { id: "an_04", en: "Which anime centers on the alchemy rule of Equivalent Exchange?", bn: "কোন অ্যানিমের মূল ভিত্তি 'ইকুইভ্যালেন্ট এক্সচেঞ্জ' অ্যালকেমি নিয়ম?", options: ["Fullmetal Alchemist: Brotherhood", "Death Note", "Bleach"], answerIndex: 0 },
  { id: "an_05", en: "Who is the protagonist of Naruto who dreams of becoming Hokage?", bn: "হোকাগে হওয়ার স্বপ্ন দেখা ন্যারুটো অ্যানিমের প্রধান চরিত্র কে?", options: ["Sasuke Uchiha", "Naruto Uzumaki", "Kakashi Hatake"], answerIndex: 1 },
  { id: "an_06", en: "In Death Note, what is the name of Light Yagami's Shinigami?", bn: "ডেথ নোটে লাইট ইয়াকামির শিনিগামির নাম কী?", options: ["Rem", "Ryuk", "Gelus"], answerIndex: 1 },
  { id: "an_07", en: "Which anime features the Survey Corps fighting outside the walls?", bn: "কোন অ্যানিমেতে সার্ভে কর্পস দেয়ালের বাইরে লড়াই করে?", options: ["Attack on Titan", "Vinland Saga", "Code Geass"], answerIndex: 0 },
  { id: "an_08", en: "In Dragon Ball Z, what form does Goku first achieve against Frieza on Namek?", bn: "ড্রাগন বল জেডে নেমেকে ফ্রিজার বিরুদ্ধে গোকু প্রথম কোন ফর্ম অর্জন করে?", options: ["Super Saiyan", "Ultra Instinct", "Super Saiyan 3"], answerIndex: 0 },
  { id: "an_09", en: "What is the name of Luffy's signature pirate crew in One Piece?", bn: "ওয়ান পিসে লুফির বিখ্যাত জলদস্যু দলের নাম কী?", options: ["Heart Pirates", "Straw Hat Pirates", "Red Hair Pirates"], answerIndex: 1 },
  { id: "an_10", en: "In My Hero Academia, what is Izuku Midoriya's hero name?", bn: "মাই হিরো একাডেমিয়ায় ইজুকু মিদোরিয়ার হিরো নাম কী?", options: ["Dynamight", "Deku", "Ingenium"], answerIndex: 1 },
  { id: "an_11", en: "Which anime follows Lelouch vi Britannia using Geass?", bn: "কোন অ্যানিমেতে লেলুশ ভি ব্রিটানিয়া গিয়াস ক্ষমতা ব্যবহার করে?", options: ["Code Geass", "Steins;Gate", "Psycho-Pass"], answerIndex: 0 },
  { id: "an_12", en: "In Hunter x Hunter, who is Gon Freecss's best friend?", bn: "হান্টার এক্স হান্টারে গন ফ্রিকসের সবচেয়ে কাছের বন্ধু কে?", options: ["Hisoka Morow", "Killua Zoldyck", "Chrollo Lucilfer"], answerIndex: 1 },
  { id: "an_13", en: "Which Studio Ghibli film features a girl named Chihiro in a spirit bathhouse?", bn: "কোন স্টুডিও ঘিবলি চলচ্চিত্রে চিহিরো নামের মেয়েটি স্পিরিট বাথহাউসে যায়?", options: ["My Neighbor Totoro", "Spirited Away", "Princess Mononoke"], answerIndex: 1 },
  { id: "an_14", en: "In Chainsaw Man, what is the name of Denji's chainsaw devil companion?", bn: "চেইনস ম্যান অ্যানিমেতে ডেনজির চেইনস ডেভিল সঙ্গীর নাম কী?", options: ["Pochita", "Kon", "Beam"], answerIndex: 0 },
  { id: "an_15", en: "Who is the main protagonist of Bleach who becomes a Soul Reaper?", bn: "ব্লিচ অ্যানিমের প্রধান চরিত্র কে যে সোল রিপারে পরিণত হয়?", options: ["Uryu Ishida", "Ichigo Kurosaki", "Renji Abarai"], answerIndex: 1 },
  { id: "an_16", en: "In Spy x Family, what is Anya Forger's special ability?", bn: "স্পাই এক্স ফ্যামিলিতে আনিয়া ফরজারের বিশেষ ক্ষমতা কী?", options: ["Telekinesis", "Mind Reading", "Invisibility"], answerIndex: 1 },
  { id: "an_17", en: "Which anime revolves around time travel via a modified microwave phone?", bn: "কোন অ্যানিমেতে পরিবর্তিত মাইক্রোওয়েভ ফোনের মাধ্যমে টাইম ট্রাভেল দেখানো হয়?", options: ["Steins;Gate", "Erased", "Re:Zero"], answerIndex: 0 },
  { id: "an_18", en: "In Vinland Saga, which historical warrior is Thorfinn obsessed with?", bn: "ভিনল্যান্ড সাগায় থরফিন কোন যোদ্ধার প্রতি প্রতিশোধপরায়ণ থাকে?", options: ["Canute", "Askeladd", "Thorkell"], answerIndex: 1 },
  { id: "an_19", en: "What is the name of the virtual reality game in Sword Art Online?", bn: "সোর্ড আর্ট অনলাইনে ভার্চুয়াল রিয়েলিটি গেমটির নাম কী?", options: ["Alfheim Online", "Aincrad", "Gun Gale Online"], answerIndex: 1 },
  { id: "an_20", en: "In Tokyo Ghoul, what type of creature does Ken Kaneki become?", bn: "টোকিও ঘুলে কেন কানেকি কোন প্রাণীতে পরিণত হয়?", options: ["One-Eyed Ghoul", "Vampire", "Phantom"], answerIndex: 0 },
  { id: "an_21", en: "Which anime features Saitama defeating enemies with a single punch?", bn: "কোন অ্যানিমেতে সাইতামা এক ঘুষিতেই শত্রুদের হারায়?", options: ["Mob Psycho 100", "One Punch Man", "Mashle"], answerIndex: 1 },
  { id: "an_22", en: "In Mob Psycho 100, who is Shigeo Kageyama's self-proclaimed spirit master?", bn: "মব সাইকো ১০০-তে শিগেও কাগেয়ামার স্বঘোষিত স্পিরিট মাস্টার কে?", options: ["Reigen Arataka", "Dimple", "Teruki Hanazawa"], answerIndex: 0 },
  { id: "an_23", en: "Which anime follows Edward and Alphonse Elric searching for the Philosopher's Stone?", bn: "কোন অ্যানিমেতে এডওয়ার্ড ও আলফোনস এলরিক ফিলোসফার্স স্টোন খোঁজে?", options: ["Black Clover", "Fullmetal Alchemist", "Fairy Tail"], answerIndex: 1 },
  { id: "an_24", en: "In Haikyuu!!, what position does Shoyo Hinata primarily play?", bn: "হাইকিউ!! অ্যানিমেতে শোয়ো হিনাতা মূলত কোন পজিশনে খেলে?", options: ["Setter", "Middle Blocker", "Libero"], answerIndex: 1 },
  { id: "an_25", en: "Who is the captain of the Black Bulls squad in Black Clover?", bn: "ব্ল্যাক ক্লোভারে ব্ল্যাক বুলস স্কোয়াডের ক্যাপ্টেন কে?", options: ["Yami Sukehiro", "Julius Novachrono", "Fuegoleon Vermillion"], answerIndex: 0 },
  { id: "an_26", en: "In Cowboy Bebop, what is the name of the crew's spaceship?", bn: "কাউবয় বিবপে ক্রুদের মহাকাশযানের নাম কী?", options: ["Swordfish II", "Bebop", "Red Tail"], answerIndex: 1 },
  { id: "an_27", en: "Which anime features characters competing in high-stakes soccer to become Japan's top striker?", bn: "কোন অ্যানিমেতে জাপানের সেরা স্ট্রাইকার হতে কঠোর ফুটবল প্রতিযোগিতা হয়?", options: ["Blue Lock", "Ao Ashi", "Captain Tsubasa"], answerIndex: 0 },
  { id: "an_28", en: "In Neon Genesis Evangelion, what are the giant bio-mechs piloted by children called?", bn: "নিয়ন জেনেসিস ইভাঞ্জেলিয়নে শিশুদের চালিত বিশাল মেকগুলোর নাম কী?", options: ["Gundams", "Evangelions", "Knightmares"], answerIndex: 1 },
  { id: "an_29", en: "Who is the main protagonist of Berserk wielding the Dragonslayer sword?", bn: "ড্রাগনস্লেয়ার তলোয়ার বহনকারী বার্সার্ক অ্যানিমের প্রধান চরিত্র কে?", options: ["Griffith", "Guts", "Rickert"], answerIndex: 1 },
  { id: "an_30", en: "In Demon Slayer, who is Nezuko Kamado's older brother?", bn: "ডেমন স্লেয়ারে নেজুকো কামাদোর বড় ভাই কে?", options: ["Zenitsu Agatsuma", "Tanjiro Kamado", "Inosuke Hashibira"], answerIndex: 1 },
  { id: "an_31", en: "Which anime follows Subaru Natsuki gaining 'Return by Death'?", bn: "কোন অ্যানিমেতে সুবারু নাটসুকি 'রিটার্ন বাই ডেথ' ক্ষমতা পায়?", options: ["Re:Zero", "Konosuba", "Sword Art Online"], answerIndex: 0 },
  { id: "an_32", en: "In Naruto Shippuden, which organization collects the Tailed Beasts?", bn: "ন্যারুটো শিপুডেনে কোন সংগঠন টেইলড বিস্ট সংগ্রহ করে?", options: ["Root", "Akatsuki", "Kara"], answerIndex: 1 },
  { id: "an_33", en: "What is the name of the guild Lucy Heartfilia joins in Fairy Tail?", bn: "ফেয়ারি টেইলে লুসি হার্টফিলিয়া কোন গিল্ডে যোগ দেয়?", options: ["Blue Pegasus", "Fairy Tail", "Sabertooth"], answerIndex: 1 },
  { id: "an_34", en: "In Kaguya-sama: Love Is War, what is the name of the student council president?", bn: "কাগুয়া-সামা: লাভ ইজ ওয়ারে স্টুডেন্ট কাউন্সিল প্রেসিডেন্টের নাম কী?", options: ["Yu Ishigami", "Miyuki Shirogane", "Kaguya Shinomiya"], answerIndex: 1 },
  { id: "an_35", en: "Which anime is set in a fantasy world where Rimuru Tempest becomes a slime?", bn: "কোন অ্যানিমেতে রিমুরু টেম্পেস্ট একটি স্লাইম হিসেবে জন্ম নেয়?", options: ["That Time I Got Reincarnated as a Slime", "Overlord", "Mushoku Tensei"], answerIndex: 0 },
  { id: "an_36", en: "In One Piece, what fruit did Monkey D. Luffy eat?", bn: "ওয়ান পিসে মাঙ্কি ডি. লুফি কোন ফল খেয়েছিল?", options: ["Mera Mera no Mi", "Gomu Gomu no Mi", "Ope Ope no Mi"], answerIndex: 1 },
  { id: "an_37", en: "Who is the assassin character with white hair in Hunter x Hunter?", bn: "হান্টার এক্স হান্টারে সাদা চুলের ঘাতক চরিত্রটি কে?", options: ["Illumi Zoldyck", "Killua Zoldyck", "Leorio Paradinight"], answerIndex: 1 },
  { id: "an_38", en: "Which Makoto Shinkai film features Taki and Mitsuha swapping bodies?", bn: "মাকোতো শিনকাইয়ের কোন চলচ্চিত্রে তাকি ও মিতসুহা শরীর বদল করে?", options: ["Weathering With You", "Your Name", "Suzume"], answerIndex: 1 },
  { id: "an_39", en: "In Death Note, what is L's real name revealed later in the series?", bn: "ডেথ নোটে এল-এর আসল নাম কী?", options: ["L Lawliet", "Near", "Mello"], answerIndex: 0 },
  { id: "an_40", en: "Which anime features volleyball teams competing at Miyagi Prefecture qualifiers?", bn: "কোন অ্যানিমেতে মিয়াগি প্রিফেকচার বাছাইয়ে ভলিবল দলগুলো প্রতিযোগিতা করে?", options: ["Haikyuu!!", "Slam Dunk", "Kuroko's Basketball"], answerIndex: 0 },
  { id: "an_41", en: "In Demon Slayer, which Hashira uses Insect Breathing?", bn: "ডেমন স্লেয়ারে কোন হাশিরা ইনসেক্ট ব্রিদিং ব্যবহার করে?", options: ["Mitsuri Kanroji", "Shinobu Kocho", "Tengen Uzui"], answerIndex: 1 },
  { id: "an_42", en: "What is the name of the main school in My Hero Academia?", bn: "মাই হিরো একাডেমিয়ার প্রধান স্কুলের নাম কী?", options: ["Shiketsu High", "U.A. High School", "Ketsubutsu Academy"], answerIndex: 1 },
  { id: "an_43", en: "In Dragon Ball, who created the Dragon Balls on Earth?", bn: "ড্রাগন বলে পৃথিবীর ড্রাগন বল কে তৈরি করেছিলেন?", options: ["Kami", "King Kai", "Whis"], answerIndex: 0 },
  { id: "an_44", en: "Which anime features Ainz Ooal Gown inside the game YGGDRASIL?", bn: "কোন অ্যানিমেতে আইনজ ওল গাউন ইগড্রাসিল গেমের ভেতরে আটকে পড়ে?", options: ["Overlord", "Log Horizon", "No Game No Life"], answerIndex: 0 },
  { id: "an_45", en: "In Attack on Titan, who holds the Founding Titan at the start of the story?", bn: "অ্যাটাক অন টাইটানের শুরুতে ফাউন্ডিং টাইটান কার কাছে ছিল?", options: ["Frieda Reiss", "Zeke Yeager", "Annie Leonhart"], answerIndex: 0 },
  { id: "an_46", en: "Which sports anime centers on Hanamichi Sakuragi joining a basketball team?", bn: "কোন স্পোর্টস অ্যানিমেতে হানামিচি সাকুরাগি বাস্কেটবল দলে যোগ দেয়?", options: ["Kuroko's Basketball", "Slam Dunk", "Run with the Wind"], answerIndex: 1 },
  { id: "an_47", en: "In Frieren: Beyond Journey's End, what long-lived species is Frieren?", bn: "ফ্রিয়েরেন: বিয়ন্ড জার্নিজ এন্ডে ফ্রিয়েরেন কোন দীর্ঘায়ু প্রজাতির?", options: ["Dwarf", "Elf", "Demon"], answerIndex: 1 },
  { id: "an_48", en: "In Naruto, who was Naruto Uzumaki's sensei on Team 7?", bn: "ন্যারুটোতে টিম সেভেনের সেন্সেই কে ছিলেন?", options: ["Iruka Umino", "Kakashi Hatake", "Jiraiya"], answerIndex: 1 },
  { id: "an_49", en: "Which anime follows Maomao solving mysteries as an apothecary in the rear palace?", bn: "কোন অ্যানিমেতে মাওমাও অন্দরমহলে ভেষজবিদ হিসেবে রহস্য সমাধান করে?", options: ["The Apothecary Diaries", "Violet Evergarden", "Horimiya"], answerIndex: 0 },
  { id: "an_50", en: "In One Piece, what is the ultimate treasure sought by pirates?", bn: "ওয়ান পিসে জলদস্যুদের কাঙ্ক্ষিত চূড়ান্ত গুপ্তধনের নাম কী?", options: ["All Blue", "One Piece", "Poneglyph"], answerIndex: 1 }
];

const JJK_QUESTIONS = [
  { id: "jjk_01", en: "What is the name of Yuji Itadori's signature cursed technique-infused strike?", bn: "ইউজির বিখ্যাত অভিশপ্ত শক্তি-যুক্ত আঘাতের নাম কী?", options: ["Black Flash", "Hollow Purple", "Malevolent Shrine"], answerIndex: 0 },
  { id: "jjk_02", en: "Which Domain Expansion belongs to Ryomen Sukuna?", bn: "রিয়োমেন সুকুনার ডোমেইন এক্সপ্যানশনের নাম কী?", options: ["Unlimited Void", "Malevolent Shrine", "Self-Embodiment of Perfection"], answerIndex: 1 },
  { id: "jjk_03", en: "Who creates transfigured humans using Idle Transfiguration?", bn: "আইডল ট্রান্সফিগারেশন ব্যবহার করে রূপান্তরিত মানুষ তৈরি করে কে?", options: ["Jogo", "Hanami", "Mahito"], answerIndex: 2 },
  { id: "jjk_04", en: "Who wields Playful Cloud in Jujutsu Kaisen and fights without cursed energy?", bn: "জুজুৎসু কাইসেনে প্লেফুল ক্লাউড ব্যবহারকারী ও অভিশপ্ত শক্তিহীন যোদ্ধা কে?", options: ["Toji Fushiguro", "Toge Inumaki", "Aoi Todo"], answerIndex: 0 },
  { id: "jjk_05", en: "What is Megumi Fushiguro's inherited clan technique?", bn: "মেগুমি ফুশিগুরোর বংশগত কার্স টেকনিকের নাম কী?", options: ["Limitless", "Ten Shadows Technique", "Cursed Speech"], answerIndex: 1 },
  { id: "jjk_06", en: "Which finger number of Sukuna did Yuji Itadori swallow first?", bn: "ইউজি ইতাদোরি প্রথমে সুকুনার কত নম্বর আঙুল গিলেছিল?", options: ["1st Finger", "5th Finger", "3rd Finger"], answerIndex: 0 },
  { id: "jjk_07", en: "What is Satoru Gojo's Domain Expansion called?", bn: "সাতোরু গোজোর ডোমেইন এক্সপ্যানশনের নাম কী?", options: ["Coffin of the Iron Mountain", "Unlimited Void", "Chimera Shadow Garden"], answerIndex: 1 },
  { id: "jjk_08", en: "What is Aoi Todo's cursed technique that swaps targets with a clap?", bn: "তালি দিয়ে লক্ষ্য বদল করা আওই তোদোর কার্স টেকনিকের নাম কী?", options: ["Boogie Woogie", "Straw Doll Technique", "Projection Sorcery"], answerIndex: 0 },
  { id: "jjk_09", en: "Who is the protagonist of Jujutsu Kaisen 0 who becomes Rika's partner?", bn: "জুজুৎসু কাইসেন ০-এর প্রধান চরিত্র কে যে রিকার সঙ্গী হয়?", options: ["Kento Nanami", "Yuta Okkotsu", "Kinji Hakari"], answerIndex: 1 },
  { id: "jjk_10", en: "What is Nobara Kugisaki's cursed technique using a hammer and straw doll?", bn: "হাতুড়ি ও খড়ের পুতুল ব্যবহার করা নোবারা কুগিসাকির কার্স টেকনিকের নাম কী?", options: ["Blood Manipulation", "Straw Doll Technique", "Disaster Flames"], answerIndex: 1 }
];

const POINTS_PER_WIN = 500;
const TIME_LIMIT_MS = 60 * 1000;
const ROTATION_ORDER = ["gk", "anime", "jjk"];

const QUESTION_BANKS = {
  gk: GK_QUESTIONS,
  anime: ANIME_QUESTIONS,
  jjk: JJK_QUESTIONS
};

const threadProgress = new Map();
const playerScores = new Map();

function getThreadState(threadID) {
  if (!threadProgress.has(threadID)) {
    threadProgress.set(threadID, {
      rotationIndex: 0,
      askedIds: {
        gk: new Set(),
        anime: new Set(),
        jjk: new Set()
      }
    });
  }
  return threadProgress.get(threadID);
}

function addPlayerPoints(uid, pts) {
  const key = String(uid);
  const nextScore = (playerScores.get(key) || 0) + pts;
  playerScores.set(key, nextScore);
  return nextScore;
}

function getPlayerPoints(uid) {
  return playerScores.get(String(uid)) || 0;
}

function normalizeCategory(raw) {
  if (!raw) return "all";
  const c = String(raw).toLowerCase().trim();
  if (["jjk", "jujutsu", "jujutsukaisen", "gojo", "sukuna"].includes(c)) return "jjk";
  if (["anime", "otaku", "manga"].includes(c)) return "anime";
  if (["gk", "general", "knowledge", "world", "bangla"].includes(c)) return "gk";
  if (["all", "cycle", "mix", "rot", "any"].includes(c)) return "all";
  return null;
}

function parseUserChoice(body) {
  if (!body) return -1;
  const trimmed = body.trim().toLowerCase();
  if (trimmed === "1" || trimmed === "a") return 0;
  if (trimmed === "2" || trimmed === "b") return 1;
  if (trimmed === "3" || trimmed === "c") return 2;
  return -1;
}

function pickNextQuestion(threadID, mode) {
  const state = getThreadState(threadID);
  let targetCat = mode;

  if (mode === "all") {
    targetCat = ROTATION_ORDER[state.rotationIndex % ROTATION_ORDER.length];
    state.rotationIndex = (state.rotationIndex + 1) % ROTATION_ORDER.length;
  }

  const pool = QUESTION_BANKS[targetCat];
  const usedSet = state.askedIds[targetCat];

  let available = pool.filter((q) => !usedSet.has(q.id));
  if (available.length === 0) {
    usedSet.clear();
    available = [...pool];
  }

  const chosen = available[global.utils.randomNumber(0, available.length - 1)];
  usedSet.add(chosen.id);

  return {
    category: targetCat,
    question: chosen,
    askedCount: usedSet.size,
    totalCount: pool.length
  };
}

function formatCategoryBadge(category) {
  if (category === "gk") return `🌍 GK (${GK_QUESTIONS.length})`;
  if (category === "anime") return `🎌 ANIME (${ANIME_QUESTIONS.length})`;
  return `⚡ JUJUTSU KAISEN (${JJK_QUESTIONS.length})`;
}

function formatQuestionBody(category, q) {
  if (category === "gk") {
    return q.bn;
  }
  return `${q.en}\n🇧🇩 ${q.bn}`;
}

module.exports = {
  config: {
    name: "quizz",
    aliases: ["quiz", "q"],
    version: "4.0",
    author: "Goat Studio",
    countDown: 5,
    role: 0,
    description: {
      en: "Unique quiz game with 50 Bangla GK, 50 Anime, and 10 JJK questions (+500 points per win, English result)",
      bn: "৫০টি সাধারণ জ্ঞান, ৫০টি এনিমি এবং ১০টি জুজুৎসু কাইসেন প্রশ্নসহ ইউনিক কুইজ গেম (প্রতি জয়ে +৫০০ পয়েন্ট, ফলাফল ইংরেজিতে)"
    },
    category: "game",
    guide: {
      en: "{pn} [all|gk|anime|jjk|score|reset]\n   Example: {pn}\n   Example: {pn} gk\n   Example: {pn} score\n   Example: {pn} reset",
      bn: "{pn} [all|gk|anime|jjk|score|reset]\n   উদাহরণ: {pn}\n   উদাহরণ: {pn} gk\n   উদাহরণ: {pn} score\n   উদাহরণ: {pn} reset"
    }
  },

  langs: {
    en: {
      invalidCategory: "⚠️ Invalid option '%1'. Use: all, gk, anime, jjk, score, or reset.\n📌 Example: %2",
      resetDone: "🔄 Quiz progress & scores reset for this chat! Ready for a fresh round.",
      scoreBoard: "🏅 【 QUIZ SCOREBOARD 】\n👤 Player: %1\n⭐ Total Points: %2 PTS\n💰 Balance: $%3",
      quizCard: "🎮✨ 【 ULTIMATE QUIZ ARENA 】 ✨🎮\n🏷️ Mode: %1\n📈 Pool Progress: %2/%3\n━━━━━━━━━━━━━━━━━━━━━━\n❓ %4\n\n1️⃣ %5\n2️⃣ %6\n3️⃣ %7\n━━━━━━━━━━━━━━━━━━━━━━\n⏳ Time: 60s | 🏆 Win Reward: +%8 PTS\n💬 Reply with 1, 2, or 3 (or A, B, C) to play!",
      timeoutResult: "⏰💔 【 ROUND LOST — TIME EXPIRED 】\n⏱️ No valid answer was submitted within 60 seconds.\n✅ Correct Answer: %1. %2\n🏅 Current Points: %3 PTS",
      wrongResult: "❌💥 【 ROUND LOST — WRONG CHOICE 】\n🚫 '%1' is incorrect!\n✅ Correct Answer: %2. %3\n🏅 Current Points: %4 PTS",
      winResult: "🏆🎉 【 VICTORY! YOU WON THE ROUND 】 🎉🏆\n🌟 Champion: %1\n✅ Correct Answer: %2. %3\n⚡ Points Earned: +%4 PTS\n🏅 Total Points: %5 PTS",
      error: "⚠️ Something went wrong while running the quiz game. Please try again."
    },
    bn: {
      invalidCategory: "⚠️ ভুল অপশন '%1'। ব্যবহার করুন: all, gk, anime, jjk, score অথবা reset।\n📌 উদাহরণ: %2",
      resetDone: "🔄 এই চ্যাটের কুইজ প্রোগ্রেস ও স্কোর রিসেট করা হয়েছে! নতুন রাউন্ডের জন্য প্রস্তুত।",
      scoreBoard: "🏅 【 কুইজ স্কোরবোর্ড 】\n👤 খেলোয়াড়: %1\n⭐ মোট পয়েন্ট: %2 PTS\n💰 ব্যালেন্স: $%3",
      quizCard: "🎮✨ 【 আল্টিমেট কুইজ এরিনা 】 ✨🎮\n🏷️ ক্যাটাগরি: %1\n📈 পুল অগ্রগতি: %2/%3\n━━━━━━━━━━━━━━━━━━━━━━\n❓ %4\n\n1️⃣ %5\n2️⃣ %6\n3️⃣ %7\n━━━━━━━━━━━━━━━━━━━━━━\n⏳ সময়: ৬০ সেকেন্ড | 🏆 জিতলে: +%8 PTS\n💬 খেলতে ১, ২ অথবা ৩ (বা A, B, C) রিপ্লাই দিন!",
      timeoutResult: "⏰💔 【 ROUND LOST — TIME EXPIRED 】\n⏱️ No valid answer was submitted within 60 seconds.\n✅ Correct Answer: %1. %2\n🏅 Current Points: %3 PTS",
      wrongResult: "❌💥 【 ROUND LOST — WRONG CHOICE 】\n🚫 '%1' is incorrect!\n✅ Correct Answer: %2. %3\n🏅 Current Points: %4 PTS",
      winResult: "🏆🎉 【 VICTORY! YOU WON THE ROUND 】 🎉🏆\n🌟 Champion: %1\n✅ Correct Answer: %2. %3\n⚡ Points Earned: +%4 PTS\n🏅 Total Points: %5 PTS",
      error: "⚠️ কুইজ গেম চালাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
    }
  },

  onStart: async function ({ api, event, args, message, usersData, getLang, commandName }) {
    try {
      const prefix = (global.utils && typeof global.utils.getPrefix === "function")
        ? (global.utils.getPrefix(event.threadID) || "/")
        : ((global.GoatBot && global.GoatBot.config && global.GoatBot.config.prefix) || "/");
      const cmdLabel = `${prefix}${commandName}`;
      const rawArg = args[0] ? String(args[0]).toLowerCase().trim() : "";

      if (["reset", "clear"].includes(rawArg)) {
        threadProgress.delete(event.threadID);
        playerScores.clear();
        return message.reply(getLang("resetDone"));
      }

      if (["score", "points", "pts", "stat", "stats"].includes(rawArg)) {
        const userName = await usersData.getName(event.senderID);
        const userData = await usersData.get(event.senderID);
        const currentMoney = Number(userData && userData.money ? userData.money : 0);
        const pts = getPlayerPoints(event.senderID);
        return message.reply(getLang("scoreBoard", userName, pts, currentMoney));
      }

      const mode = normalizeCategory(rawArg);
      if (!mode) {
        return message.reply(getLang("invalidCategory", args[0], cmdLabel));
      }

      const picked = pickNextQuestion(event.threadID, mode);
      const q = picked.question;
      const badge = formatCategoryBadge(picked.category);
      const formattedQuestion = formatQuestionBody(picked.category, q);
      const [opt1, opt2, opt3] = q.options;

      const sentInfo = await message.reply(
        getLang(
          "quizCard",
          badge,
          picked.askedCount,
          picked.totalCount,
          formattedQuestion,
          opt1,
          opt2,
          opt3,
          POINTS_PER_WIN
        )
      );

      if (!sentInfo || !sentInfo.messageID) {
        return;
      }

      const timerId = setTimeout(async () => {
        const active = global.GoatBot.onReply.get(sentInfo.messageID);
        if (!active || active.solved) return;

        active.solved = true;
        global.GoatBot.onReply.delete(sentInfo.messageID);

        const correctNum = active.answerIndex + 1;
        const correctText = active.options[active.answerIndex];
        const currentPts = getPlayerPoints(active.author);

        try {
          await api.sendMessage(
            getLang("timeoutResult", correctNum, correctText, currentPts),
            event.threadID,
            sentInfo.messageID
          );
        } catch (err) {
          // Ignore send failure during timeout cleanup
        }
      }, TIME_LIMIT_MS);

      global.GoatBot.onReply.set(sentInfo.messageID, {
        commandName,
        messageID: sentInfo.messageID,
        threadID: event.threadID,
        author: event.senderID,
        answerIndex: q.answerIndex,
        options: q.options,
        points: POINTS_PER_WIN,
        timerId,
        solved: false
      });
    } catch (error) {
      console.error("quizz v4.0 onStart error:", error);
      return message.reply(getLang("error"));
    }
  },

  onReply: async function ({ event, message, Reply, usersData, getLang }) {
    try {
      const activeReply = global.GoatBot.onReply.get(Reply.messageID) || Reply;
      if (!activeReply || activeReply.solved) return;

      const choiceIndex = parseUserChoice(event.body);
      if (choiceIndex === -1) return;

      activeReply.solved = true;
      if (activeReply.timerId) {
        clearTimeout(activeReply.timerId);
      }
      global.GoatBot.onReply.delete(activeReply.messageID);

      const correctNum = activeReply.answerIndex + 1;
      const correctText = activeReply.options[activeReply.answerIndex];
      const responderPts = getPlayerPoints(event.senderID);

      if (choiceIndex !== activeReply.answerIndex) {
        return message.reply(
          getLang("wrongResult", event.body.trim(), correctNum, correctText, responderPts)
        );
      }

      const userName = await usersData.getName(event.senderID);
      const totalPts = addPlayerPoints(event.senderID, activeReply.points);

      const userData = await usersData.get(event.senderID);
      const currentMoney = Number(userData && userData.money ? userData.money : 0);
      await usersData.set(event.senderID, currentMoney + activeReply.points, "money");

      return message.reply(
        getLang("winResult", userName, correctNum, correctText, activeReply.points, totalPts)
      );
    } catch (error) {
      console.error("quizz v4.0 onReply error:", error);
      return message.reply(getLang("error"));
    }
  }
};
