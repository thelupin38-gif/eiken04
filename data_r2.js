// 筆記 大問3(語句整序)15問 / 大問4(長文読解)A・B・C 各3セット
// pieces: ①〜⑤の語句(与えられた順)。order: 正しい並び(piecesのインデックス)。
// combos: 選択肢[2番目, 4番目](piecesのインデックス)。answer: 正解の選択肢番号(0始まり)。

const DATA_PART3 = [
  { id: "p3-01", ja: "あなたは何のスポーツが好きですか。", lead: "", tail: "?",
    pieces: ["sport", "you", "what", "do", "like"], order: [2,0,3,1,4],
    combos: [[0,1],[2,3],[1,4],[3,0]], answer: 0,
    expl: "What sport do you like? / 2番目=①sport、4番目=②you" },
  { id: "p3-02", ja: "私は昨夜、宿題をしませんでした。", lead: "", tail: "last night.",
    pieces: ["do", "did", "my homework", "not", "I"], order: [4,1,3,0,2],
    combos: [[1,0],[4,3],[3,2],[0,4]], answer: 0,
    expl: "I did not do my homework last night. / 2番目=②did、4番目=①do" },
  { id: "p3-03", ja: "彼は放課後に図書館で勉強します。", lead: "", tail: ".",
    pieces: ["in", "after school", "studies", "the library", "he"], order: [4,2,0,3,1],
    combos: [[2,3],[0,1],[4,0],[1,2]], answer: 0,
    expl: "He studies in the library after school. / 2番目=③studies、4番目=④the library" },
  { id: "p3-04", ja: "私の姉は週末に料理をすることが好きです。", lead: "", tail: ".",
    pieces: ["to", "likes", "on weekends", "cook", "my sister"], order: [4,1,0,3,2],
    combos: [[1,3],[0,2],[4,1],[3,0]], answer: 0,
    expl: "My sister likes to cook on weekends. / 2番目=②likes、4番目=④cook" },
  { id: "p3-05", ja: "あなたは今朝、何時に起きましたか。", lead: "", tail: "?",
    pieces: ["did", "get up", "what time", "you", "this morning"], order: [2,0,3,1,4],
    combos: [[0,1],[2,4],[3,0],[1,3]], answer: 0,
    expl: "What time did you get up this morning? / 2番目=①did、4番目=②get up" },
  { id: "p3-06", ja: "私にあなたの写真を見せてください。", lead: "", tail: ".",
    pieces: ["me", "show", "your", "pictures", "please"], order: [4,1,0,2,3],
    combos: [[1,2],[4,0],[0,3],[2,1]], answer: 0,
    expl: "Please show me your pictures. / 2番目=②show、4番目=③your" },
  { id: "p3-07", ja: "私の学校には大きな体育館があります。", lead: "", tail: ".",
    pieces: ["big", "my school", "a", "gym", "has"], order: [1,4,2,0,3],
    combos: [[4,0],[1,2],[2,3],[0,4]], answer: 0,
    expl: "My school has a big gym. / 2番目=⑤has、4番目=①big" },
  { id: "p3-08", ja: "トムは日本の食べ物に興味があります。", lead: "Tom", tail: ".",
    pieces: ["interested", "food", "in", "is", "Japanese"], order: [3,0,2,4,1],
    combos: [[0,4],[3,2],[2,1],[4,0]], answer: 0,
    expl: "Tom is interested in Japanese food. / 2番目=①interested、4番目=⑤Japanese" },
  { id: "p3-09", ja: "私は来週、祖母を訪ねるつもりです。", lead: "I", tail: "next week.",
    pieces: ["visit", "am", "my grandmother", "going", "to"], order: [1,3,4,0,2],
    combos: [[3,0],[1,4],[4,2],[0,3]], answer: 0,
    expl: "I am going to visit my grandmother next week. / 2番目=④going、4番目=①visit" },
  { id: "p3-10", ja: "あなたのお兄さんはギターを弾くことができますか。", lead: "", tail: "?",
    pieces: ["play", "your brother", "can", "the", "guitar"], order: [2,1,0,3,4],
    combos: [[1,3],[2,0],[0,4],[3,1]], answer: 0,
    expl: "Can your brother play the guitar? / 2番目=②your brother、4番目=④the" },
  { id: "p3-11", ja: "駅への道を教えてくれませんか。", lead: "", tail: "?",
    pieces: ["me", "could you", "the way", "tell", "to the station"], order: [1,3,0,2,4],
    combos: [[3,2],[1,0],[0,4],[2,3]], answer: 0,
    expl: "Could you tell me the way to the station? / 2番目=④tell、4番目=③the way" },
  { id: "p3-12", ja: "私の町には訪れる場所がたくさんあります。", lead: "There", tail: ".",
    pieces: ["places", "are", "in my town", "many", "to visit"], order: [1,3,0,4,2],
    combos: [[3,4],[1,0],[0,2],[4,1]], answer: 0,
    expl: "There are many places to visit in my town. / 2番目=④many、4番目=⑤to visit" },
  { id: "p3-13", ja: "この本はあの本よりもおもしろいです。", lead: "This book", tail: ".",
    pieces: ["interesting", "is", "more", "that one", "than"], order: [1,2,0,4,3],
    combos: [[2,4],[1,0],[0,3],[4,2]], answer: 0,
    expl: "This book is more interesting than that one. / 2番目=③more、4番目=⑤than" },
  { id: "p3-14", ja: "あなたは冬と夏ではどちらが好きですか。", lead: "", tail: ", winter or summer?",
    pieces: ["better", "like", "do", "which", "you"], order: [3,2,4,1,0],
    combos: [[2,1],[3,4],[4,0],[1,2]], answer: 0,
    expl: "Which do you like better, winter or summer? / 2番目=③do、4番目=②like" },
  { id: "p3-15", ja: "私は昨日、友達とテニスをして楽しみました。", lead: "I", tail: "yesterday.",
    pieces: ["with", "tennis", "playing", "enjoyed", "my friends"], order: [3,2,1,0,4],
    combos: [[2,0],[3,1],[1,4],[0,2]], answer: 0,
    expl: "I enjoyed playing tennis with my friends yesterday. / 2番目=③playing、4番目=①with" }
];

const DATA_PART4A = [
  { id: "p4a-01", title: "Spring Concert",
    passage: "Spring Concert\n\nThe Green City Junior High School music club will have a concert.\n\nDate: Saturday, April 18\nTime: 2:00 p.m. – 4:00 p.m.\nPlace: School gym\nTickets: Free\n\nThe club members will play 10 famous songs. After the concert, you can enjoy tea and cookies in the cafeteria.",
    questions: [
      { q: "When will the concert start?", choices: ["At 4:00 in the afternoon.", "At 2:00 in the afternoon.", "At 10:00 in the morning.", "On Sunday evening."], answer: 1, expl: "Time: 2:00 p.m. – 4:00 p.m. なので午後2時に始まります。" },
      { q: "After the concert, people can", choices: ["buy the club's CDs.", "play songs with the club.", "have tea and cookies.", "watch a movie in the gym."], answer: 2, expl: "最後の文に「コンサートの後、カフェテリアでお茶とクッキーを楽しめます」とあります。" }
    ] },
  { id: "p4a-02", title: "City Zoo Night Tour",
    passage: "City Zoo Night Tour\n\nSee the animals at night!\n\nDates: August 1 – August 3\nTime: 7:00 p.m. – 9:00 p.m.\nPrice: Adults $10 / Children (6–12) $5 / Under 6 Free\n\nYou can watch the lions at dinner time and give food to the rabbits.\nPlease come to the East Gate by 6:45 p.m.",
    questions: [
      { q: "How much is a ticket for a ten-year-old child?", choices: ["$10.", "$3.", "Free.", "$5."], answer: 3, expl: "Children (6–12) $5 とあるので、10歳の子どもは5ドルです。" },
      { q: "People who join the tour should", choices: ["go to the East Gate by 6:45 p.m.", "bring food for the lions.", "buy tickets at the West Gate.", "arrive at the zoo at 9:00 p.m."], answer: 0, expl: "「6時45分までに東ゲートに来てください」とあります。" }
    ] },
  { id: "p4a-03", title: "Cooking Class for Kids",
    passage: "Cooking Class for Kids\n\nLet's learn to make pizza!\n\nPlace: Sunny Town Community Center\nDate: Sunday, November 8\nTime: 10:00 a.m. – 1:00 p.m.\nCost: $3 (for food)\n\nPlease bring an apron and a towel.\nOnly 15 students can join this class.\nCall Ms. Baker (555-0123) before November 1.",
    questions: [
      { q: "What will the students make in this class?", choices: ["Cookies.", "Pizza.", "Curry.", "Sandwiches."], answer: 1, expl: "Let's learn to make pizza! とあるのでピザを作ります。" },
      { q: "People who want to join the class must", choices: ["send an e-mail to Ms. Baker.", "bring $15 to the center.", "call Ms. Baker before November 1.", "visit the center on November 1."], answer: 2, expl: "「11月1日より前にベーカーさんに電話してください」とあります。" }
    ] }
];

const DATA_PART4B = [
  { id: "p4b-01", title: "Eメール(誕生日パーティー)",
    passage: "From: Kenta Mori\nTo: Lisa Brown\nDate: May 12\nSubject: My birthday party\n\nHi Lisa,\nI'm going to have a birthday party at my house next Saturday. It will start at eleven in the morning. My mother will make pizza and a big cake for us. Can you come? My friends Jun and Miki will come, too. Please bring your favorite games.\nYour friend,\nKenta\n\n----------\n\nFrom: Lisa Brown\nTo: Kenta Mori\nDate: May 12\nSubject: Thank you!\n\nHi Kenta,\nThank you for inviting me! Of course I will come. I have a fun card game from Australia, so I'll bring it. What do you want for your birthday present? I'll go shopping with my sister on Friday.\nSee you soon,\nLisa",
    questions: [
      { q: "When will the party start?", choices: ["At 11:00 next Saturday morning.", "At 11:00 next Sunday morning.", "At 1:00 next Saturday afternoon.", "At 11:00 this Friday morning."], answer: 0, expl: "next Saturday に start at eleven in the morning(午前11時)とあります。" },
      { q: "What will Lisa bring to the party?", choices: ["A big cake.", "A card game.", "Pizza.", "A present from her sister."], answer: 1, expl: "リサは「オーストラリアのカードゲームを持って行く」と書いています。" },
      { q: "What will Lisa do on Friday?", choices: ["Have a party at her house.", "Make a cake with her mother.", "Play games with Jun and Miki.", "Go shopping with her sister."], answer: 3, expl: "「金曜日に姉(妹)と買い物に行く」と書いています。" }
    ] },
  { id: "p4b-02", title: "Eメール(京都旅行)",
    passage: "From: Amy Carter\nTo: Grandma\nDate: October 20\nSubject: My school trip\n\nDear Grandma,\nHow are you? Last week, I went to Kyoto on a school trip. We stayed there for two days. On the first day, we visited some old temples. They were beautiful. On the second day, I bought green tea cookies for you. I'll visit you with Mom next Sunday and give them to you.\nLove,\nAmy\n\n----------\n\nFrom: Grandma\nTo: Amy Carter\nDate: October 21\nSubject: Thank you\n\nDear Amy,\nThank you for your e-mail. I'm happy because you will come to see me. I love green tea very much. I'll make an apple pie for you and your mom. Grandpa wants to hear about your trip, too.\nLove,\nGrandma",
    questions: [
      { q: "How long did Amy stay in Kyoto?", choices: ["For one day.", "For two days.", "For one week.", "For two weeks."], answer: 1, expl: "We stayed there for two days.(2日間滞在した)とあります。" },
      { q: "What did Amy buy for her grandmother?", choices: ["An apple pie.", "Old temple pictures.", "Green tea cookies.", "A cup for green tea."], answer: 2, expl: "2日目に「おばあちゃんのために抹茶クッキーを買った」とあります。" },
      { q: "What will Amy's grandmother make?", choices: ["Green tea.", "Cookies.", "A cake.", "An apple pie."], answer: 3, expl: "おばあちゃんは「アップルパイを作ります」と書いています。" }
    ] },
  { id: "p4b-03", title: "Eメール(サッカーの大会)",
    passage: "From: Mark Davis\nTo: Taro Suzuki\nDate: June 2\nSubject: Big news!\n\nHi Taro,\nI have big news. Our soccer team won the city tournament last Sunday! I got two goals in the last game. My father was very happy and took many pictures. Next month, our team will play in a bigger tournament in Greenville. Can you come and watch the game?\nYour friend,\nMark\n\n----------\n\nFrom: Taro Suzuki\nTo: Mark Davis\nDate: June 3\nSubject: Congratulations!\n\nHi Mark,\nCongratulations! That's great news. I want to watch your game in Greenville, but I can't. My family will go camping that weekend. After you come back, please show me your father's pictures. Let's practice soccer together in the park next Wednesday.\nSee you,\nTaro",
    questions: [
      { q: "What happened last Sunday?", choices: ["Mark's team won the city tournament.", "Mark went camping with his family.", "Taro watched Mark's game.", "Mark's father played soccer."], answer: 0, expl: "「先週の日曜日、ぼくたちのチームが市の大会で優勝した」とあります。" },
      { q: "Why can't Taro watch the game in Greenville?", choices: ["Because he has a soccer game.", "Because his family will go camping.", "Because he will take pictures.", "Because he must study."], answer: 1, expl: "タロウは「その週末は家族でキャンプに行く」と書いています。" },
      { q: "What will Mark and Taro do next Wednesday?", choices: ["Watch a game in Greenville.", "Look at pictures together.", "Practice soccer in the park.", "Go camping together."], answer: 2, expl: "「来週の水曜日に公園でいっしょにサッカーの練習をしよう」とあります。" }
    ] }
];

const DATA_PART4C = [
  { id: "p4c-01", title: "Sara's New Hobby",
    passage: "Sara's New Hobby\n\nSara is a junior high school student in London. Last spring, her aunt gave her a camera for her birthday. Sara liked it very much. She started to take pictures of flowers in the park near her house every weekend.\n\nOne day, Sara showed her pictures to her teacher, Mr. Green. He said, \"They are wonderful!\" He told her about a photo contest in the city. Sara sent three pictures of flowers to the contest. In November, one of her pictures won second prize. Her parents were very happy.\n\nNow Sara wants to buy a bigger camera, so she helps her mother at home and gets five dollars every week. Next summer, she wants to go to the sea and take pictures there.",
    questions: [
      { q: "Who gave Sara a camera?", choices: ["Her mother.", "Her teacher.", "Her aunt.", "Her friend."], answer: 2, expl: "「昨年の春、おばが誕生日にカメラをくれた」とあります。" },
      { q: "Every weekend, Sara", choices: ["took pictures of flowers in the park.", "went shopping with her aunt.", "cleaned the park near her house.", "visited Mr. Green's house."], answer: 0, expl: "「毎週末、家の近くの公園で花の写真をとり始めた」とあります。" },
      { q: "Who told Sara about the photo contest?", choices: ["Her aunt.", "Her teacher.", "Her parents.", "Her classmate."], answer: 1, expl: "先生のグリーン先生が市のフォトコンテストについて教えてくれました。" },
      { q: "Why does Sara help her mother at home?", choices: ["Because she likes cooking.", "Because she wants to buy a bigger camera.", "Because her mother is sick.", "Because she wants new shoes."], answer: 1, expl: "「もっと大きいカメラを買いたいので、家で母を手伝って毎週5ドルもらっている」とあります。" },
      { q: "What does Sara want to do next summer?", choices: ["Win first prize in a contest.", "Give her camera to her aunt.", "Work at a camera shop.", "Take pictures at the sea."], answer: 3, expl: "「次の夏は海に行ってそこで写真をとりたい」とあります。" }
    ] },
  { id: "p4c-02", title: "Ken's Trip to Australia",
    passage: "Ken's Trip to Australia\n\nKen is twelve years old and lives in Osaka. His uncle lives in Sydney, Australia. Last August, Ken visited his uncle and stayed with him for one week. It was Ken's first trip to a foreign country.\n\nKen's uncle works at a big aquarium in Sydney. On Monday, Ken went there and watched a dolphin show. It was exciting. On Saturday, Ken and his uncle went fishing. Ken caught a big fish, and his uncle cooked it for dinner. It was delicious.\n\nIn Sydney, Ken met a boy named Jack. Jack lives near Ken's uncle's house. They played basketball together and became good friends. Now Ken studies English very hard because he wants to talk with Jack more. They send e-mails to each other every week.",
    questions: [
      { q: "How long did Ken stay in Australia?", choices: ["For three days.", "For one week.", "For two weeks.", "For one month."], answer: 1, expl: "「1週間おじのところに滞在した」とあります。" },
      { q: "Where does Ken's uncle work?", choices: ["At a fish shop.", "At a restaurant.", "At an aquarium.", "At a school."], answer: 2, expl: "「おじはシドニーの大きな水族館で働いている」とあります。" },
      { q: "What did Ken do on Saturday?", choices: ["He watched a dolphin show.", "He went fishing with his uncle.", "He cooked dinner for Jack.", "He went back to Osaka."], answer: 1, expl: "「土曜日にケンとおじは釣りに行った」とあります。" },
      { q: "Why does Ken study English very hard?", choices: ["Because he will live in Sydney.", "Because he has a test soon.", "Because he wants to work at an aquarium.", "Because he wants to talk with Jack more."], answer: 3, expl: "「ジャックともっと話したいので英語を一生けんめい勉強している」とあります。" },
      { q: "Ken and Jack", choices: ["send e-mails to each other every week.", "play basketball every week.", "go fishing every month.", "study English together at school."], answer: 0, expl: "「2人は毎週Eメールを送り合っている」とあります。" }
    ] },
  { id: "p4c-03", title: "Daniel and Rocky",
    passage: "Daniel and Rocky\n\nDaniel is ten years old and lives in a small town in Canada. Last winter, his family got a dog from an animal center. The dog's name is Rocky. He is white and very big.\n\nEvery morning, Daniel walks Rocky before breakfast. One snowy day, Daniel lost his house key near the river. He looked for it for thirty minutes, but he couldn't find it. Then Rocky found the key under a tree! Daniel was very happy and gave Rocky a special dog snack.\n\nNext month, there will be a dog contest in Daniel's town. Daniel will join it with Rocky, so he practices with Rocky every day after school. His sister, Beth, made a blue ribbon for Rocky. Daniel hopes they will win first prize.",
    questions: [
      { q: "When did Daniel's family get Rocky?", choices: ["Last winter.", "Last summer.", "Two years ago.", "Last month."], answer: 0, expl: "「昨年の冬、家族は動物センターから犬をもらった」とあります。" },
      { q: "What does Daniel do every morning?", choices: ["He makes breakfast.", "He walks his dog.", "He goes to the river.", "He practices for a contest."], answer: 1, expl: "「毎朝、朝食の前にロッキーを散歩させる」とあります。" },
      { q: "What did Rocky find under a tree?", choices: ["A dog snack.", "A blue ribbon.", "Daniel's house key.", "Daniel's glove."], answer: 2, expl: "「ロッキーが木の下でかぎを見つけた」とあります。" },
      { q: "What did Beth make?", choices: ["A dog house for Rocky.", "A snack for Rocky.", "A cake for Daniel.", "A blue ribbon for Rocky."], answer: 3, expl: "「妹(姉)のベスはロッキーのために青いリボンを作った」とあります。" },
      { q: "What will Daniel do next month?", choices: ["Get a new dog.", "Join a dog contest with Rocky.", "Move to a big city.", "Visit the animal center."], answer: 1, expl: "「来月、町で犬のコンテストがあり、ダニエルはロッキーと参加する」とあります。" }
    ] }
];
