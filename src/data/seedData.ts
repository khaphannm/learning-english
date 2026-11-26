import { ChunkItem, DailyLessonPack, StageMilestone } from '../types';

const SEED_DATE = '2026-01-01';

export const SEED_CHUNKS: ChunkItem[] = [
  // ================= WORK (9 chunks) =================
  {
    id: 'chunk-work-1a',
    phrase: "Right now, I'm juggling",
    example: "Right now, I'm juggling two client fixes and the monthly deck.",
    nuanceVi:
      'Diễn tả bạn đang xoay xở song song nhiều đầu việc một cách tự nhiên, chuyên nghiệp (thay cho "I am very busy with many tasks").',
    pillar: 'work',
    inBank: true,
    srsLevel: 1,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-work-1b',
    phrase: 'waiting on sign-off from',
    example: "I'm just waiting on sign-off from the product lead before deploying.",
    nuanceVi:
      'Chỉ việc đang chờ người/bộ phận liên quan duyệt lần cuối, nghe gọn và chuẩn ngữ cảnh công sở hơn "waiting for permission".',
    pillar: 'work',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-work-1c',
    phrase: 'should be good to go by',
    example: 'Once QA checks that ticket, we should be good to go by Friday noon.',
    nuanceVi:
      'Nghĩa là "sẽ sẵn sàng/chạy ổn vào lúc...", rất hay dùng khi chốt thời điểm hoàn thành trong daily standup.',
    pillar: 'work',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-work-2a',
    phrase: 'Just a quick heads-up',
    example: 'Just a quick heads-up—the vendor data will arrive two hours late.',
    nuanceVi:
      'Cụm mở đầu cực kỳ lịch sự và chủ động để báo trước một thay đổi hoặc trễ hẹn, tránh kiểu xin lỗi rập khuôn "I am sorry for late".',
    pillar: 'work',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-work-2b',
    phrase: 'ran into a small snag with',
    example: 'I ran into a small snag with the billing export this morning.',
    nuanceVi:
      'Báo rằng bạn gặp một trục trặc nhỏ không mong muốn nhưng vẫn trong tầm kiểm soát, nghe nhẹ nhàng hơn "big problem".',
    pillar: 'work',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-work-2c',
    phrase: 'keep you posted as soon as',
    example: "I'll keep you posted as soon as the client replies.",
    nuanceVi:
      'Cam kết cập nhật tiến độ ngay khi có tin mới, tạo sự yên tâm cho sếp hoặc đồng nghiệp.',
    pillar: 'work',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-work-3a',
    phrase: 'What if we tried',
    example: 'What if we tried batching all design reviews into Tuesday morning?',
    nuanceVi:
      'Cách đề xuất giải pháp mang tính hợp tác và cởi mở, không tạo cảm giác chê bai cách làm hiện tại.',
    pillar: 'work',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-work-3b',
    phrase: 'save us a ton of back-and-forth',
    example: 'A quick 5-minute call would save us a ton of back-and-forth on Slack.',
    nuanceVi:
      '"Đỡ tốn rất nhiều thời gian nhắn qua nhắn lại" — cụm nói tự nhiên khi muốn tối ưu quy trình làm việc.',
    pillar: 'work',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-work-3c',
    phrase: 'To put it simply',
    example: 'To put it simply, one checklist prevents half of our release bugs.',
    nuanceVi:
      'Dùng để tóm gọn ý chính sau khi giải thích dài, giúp bạn lấy lại nhịp nói trôi chảy trong cuộc họp.',
    pillar: 'work',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },

  // ================= VIETNAM (9 chunks) =================
  {
    id: 'chunk-vietnam-1a',
    phrase: 'grab a quick bite',
    example: "Want to grab a quick bite before the 1:30 call?",
    nuanceVi:
      'Rủ ai đó đi ăn trưa nhanh gọn kiểu đồng nghiệp thân thiện, tự nhiên hơn nhiều so với "have a meal quickly".',
    pillar: 'vietnam',
    inBank: true,
    srsLevel: 1,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-vietnam-1b',
    phrase: 'What I love most about',
    example: 'What I love most about Saigon is the late-night street food.',
    nuanceVi:
      'Cụm mở câu cực tốt để chia sẻ cảm nhận cá nhân khi giới thiệu đồ ăn hoặc văn hóa Việt Nam cho người nước ngoài.',
    pillar: 'vietnam',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-vietnam-1c',
    phrase: 'strong enough to wake you right up',
    example: 'One glass of cà phê sữa đá is strong enough to wake you right up.',
    nuanceVi:
      'Cách mô tả vị đậm của cà phê Việt một cách sống động thay vì chỉ nói "very strong coffee".',
    pillar: 'vietnam',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-vietnam-2a',
    phrase: 'unwind and catch up with',
    example: 'Tet is our main chance to unwind and catch up with family.',
    nuanceVi:
      '"Thư giãn và hàn huyên hỏi thăm nhau" — diễn đạt đúng tinh thần sum họp ngày Tết.',
    pillar: 'vietnam',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-vietnam-2b',
    phrase: 'a fresh start for everyone',
    example: 'Cleaning the house before Tet feels like a fresh start for everyone.',
    nuanceVi:
      'Giải thích ý nghĩa tinh thần của dịp năm mới (khởi đầu mới) bằng tiếng Anh giản dị mà sâu sắc.',
    pillar: 'vietnam',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-vietnam-2c',
    phrase: 'more about slowing down than',
    example: 'For my family, Tet is more about slowing down than big parties.',
    nuanceVi:
      'Cấu trúc so sánh sắc thái ("thiên về... hơn là...") giúp bạn tránh kể lể kiểu sách giáo khoa.',
    pillar: 'vietnam',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-vietnam-3a',
    phrase: 'takes some getting used to',
    example: 'Crossing a busy Saigon street takes some getting used to at first.',
    nuanceVi:
      'Nghĩa là "ban đầu cần thời gian để làm quen", giọng điệu thân thiện, đồng cảm với người mới tới Việt Nam.',
    pillar: 'vietnam',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-vietnam-3b',
    phrase: 'pour down out of nowhere',
    example: "In July, it'll pour down out of nowhere right around 3 p.m.",
    nuanceVi:
      'Miêu tả những cơn mưa rào Sài Gòn ập xuống bất ngờ — nghe tự nhiên hơn hẳn "rain heavily suddenly".',
    pillar: 'vietnam',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-vietnam-3c',
    phrase: 'Once you get the hang of',
    example: 'Once you get the hang of the traffic flow, driving feels easier.',
    nuanceVi:
      '"Một khi bạn đã quen nhịp / nắm được mẹo rồi thì...", rất hữu ích khi động viên bạn nước ngoài.',
    pillar: 'vietnam',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },

  // ================= CHURCH (9 chunks) =================
  {
    id: 'chunk-church-1a',
    phrase: 'How are you settling in?',
    example: 'I heard you just arrived last month—how are you settling in?',
    nuanceVi:
      'Câu hỏi thăm ấm áp dành cho giáo sĩ hoặc bạn quốc tế mới chuyển tới, thân tình hơn hẳn kiểu hỏi thông tin hành chính.',
    pillar: 'church',
    inBank: true,
    srsLevel: 1,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-church-1b',
    phrase: 'grab lunch together after service',
    example: 'A few of us usually grab lunch together after service if you want to join.',
    nuanceVi:
      'Lời mời thông công ăn trưa sau giờ nhóm cực kỳ tự nhiên, không tạo áp lực cho khách mới.',
    pillar: 'church',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-church-1c',
    phrase: 'feel right at home here',
    example: 'We really hope you feel right at home here with our fellowship.',
    nuanceVi:
      'Chúc ai đó cảm thấy thoải mái, thân thuộc như ở nhà trong cộng đồng Hội thánh.',
    pillar: 'church',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-church-2a',
    phrase: 'like a second family to me',
    example: 'Honestly, my small group has become like a second family to me.',
    nuanceVi:
      'Diễn tả sự gắn bó thân tình trong nhóm nhỏ/Hội thánh bằng ngôn ngữ đời thường ấm áp.',
    pillar: 'church',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-church-2b',
    phrase: 'walk through tough seasons together',
    example: 'Having friends who walk through tough seasons together changes everything.',
    nuanceVi:
      'Cách nói tự nhiên cho ý "cùng nhau bước qua giai đoạn khó khăn và nâng đỡ đức tin".',
    pillar: 'church',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-church-2c',
    phrase: 'recharge my spirit',
    example: 'Sunday worship and honest prayer really help me recharge my spirit.',
    nuanceVi:
      'Nghĩa là "được nạp lại sức mới về mặt tâm linh", dễ hiểu với cả bạn ngoại quốc lẫn người trẻ.',
    pillar: 'church',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-church-3a',
    phrase: 'When work gets overwhelming',
    example: 'When work gets overwhelming, I take five quiet minutes at lunch to pray.',
    nuanceVi:
      'Mở đầu tự nhiên khi chia sẻ về áp lực công việc mà không cần dùng từ vựng quá nặng nề.',
    pillar: 'church',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-church-3b',
    phrase: 'grounds me and reminds me',
    example: 'Reading a short psalm grounds me and reminds me what truly matters.',
    nuanceVi:
      '"Giúp mình giữ thăng bằng, tỉnh táo và nhớ lại điều cốt lõi" — cách làm chứng rất đời thực và khiêm nhường.',
    pillar: 'church',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
  {
    id: 'chunk-church-3c',
    phrase: 'take things one day at a time',
    example: "I'm learning to work hard and take things one day at a time.",
    nuanceVi:
      'Tinh thần tin cậy Chúa mỗi ngày, không lo âu thái quá về tương lai.',
    pillar: 'church',
    inBank: false,
    srsLevel: 0,
    nextReviewDate: SEED_DATE,
    createdAt: SEED_DATE,
  },
];

export const SEED_LESSON_PACKS: DailyLessonPack[] = [
  // ================= WORK (3 packs) =================
  {
    id: 'pack-work-1',
    pillar: 'work',
    stageTarget: 'stage3',
    title: 'Daily Standup Update Without Rambling',
    inputScript:
      "Morning everyone, quick update from my side. Right now, I'm juggling two client fixes and the monthly reporting dashboard. Yesterday I wrapped up the database cleanup, so the export speed looks way better now. For the onboarding flow, I'm just waiting on sign-off from the product team before I push it live. Once they give the green light, that piece should be good to go by tomorrow afternoon. No major blockers on my end, though I might grab ten minutes with Nam after standup to double-check one API field. That's pretty much it for me today.",
    featuredChunkIds: ['chunk-work-1a', 'chunk-work-1b', 'chunk-work-1c'],
    reflexQuestions: [
      'What are the two main things on your plate at work today?',
      'What did you manage to finish yesterday?',
      'Are you waiting on anyone else before you can move forward?',
      'When do you think your current task will be ready?',
      'Do you have any blockers you need help with today?',
      'Who do you need to sync with briefly after lunch?',
    ],
    squeezerTopic:
      'Give a clear, upbeat daily standup update covering what you finished yesterday, what you are juggling today, and one dependency you are waiting on.',
    paraphraseTip:
      'Quên từ chuyên ngành (như "deployment" hay "bottleneck")? Hãy mô tả bình dân: "putting the update online for users" hoặc "the part that is slowing us down".',
  },
  {
    id: 'pack-work-2',
    pillar: 'work',
    stageTarget: 'stage3',
    title: 'Explaining a Delay Politely & Proactively',
    inputScript:
      "Hey Sarah, thanks for checking in. Just a quick heads-up on the Q3 summary deck I promised for noon today. I ran into a small snag with the regional sales numbers because two branches submitted their sheets late last night. I've already reached out to their leads to verify the totals so we don't send out messy figures. Rather than rushing out half-checked slides, I'd love to take an extra couple of hours to make sure everything lines up cleanly. Does four o'clock still work for your review? I'll keep you posted as soon as the final file hits your inbox.",
    featuredChunkIds: ['chunk-work-2a', 'chunk-work-2b', 'chunk-work-2c'],
    reflexQuestions: [
      'Your report will be three hours late—how do you start telling your manager?',
      'What caused the unexpected delay on your task today?',
      'What have you already done to fix the issue?',
      'Why is taking an extra two hours better than rushing it now?',
      'How do you politely propose a new deadline time?',
      'How do you close the update so your teammate feels reassured?',
    ],
    squeezerTopic:
      'Explain to a foreign manager or client why a deliverable will be delayed by a few hours, what caused the snag, and your concrete plan to wrap it up.',
    paraphraseTip:
      'Bí từ "reconcile data" hay "discrepancy"? Nói đơn giản: "the numbers from two files didn\'t match, so I\'m double-checking them".',
  },
  {
    id: 'pack-work-3',
    pillar: 'work',
    stageTarget: 'stage4',
    title: 'Pitching a Practical Improvement in a Meeting',
    inputScript:
      "Before we wrap up this meeting, can I toss out a quick idea about how we handle client feedback? Lately, comments are scattered across chat threads, emails, and shared docs, so things slip through the cracks. What if we tried collecting every revision in one pinned ticket before Friday's design sync? It's a tiny shift, yet it would save us a ton of back-and-forth when deadlines get tight. To put it simply, one clear source beats chasing five separate messages. We could test it on just one project next week and see how the team feels about it.",
    featuredChunkIds: ['chunk-work-3a', 'chunk-work-3b', 'chunk-work-3c'],
    reflexQuestions: [
      'What small workflow habit at work annoys you or slows the team down?',
      'How do you jump in politely at the end of a meeting to share an idea?',
      'What concrete change would you suggest to fix that bottleneck?',
      'How would your idea help the team save time each week?',
      'How would you summarize your idea in one simple sentence?',
      'How can you suggest a low-risk trial so people say yes easily?',
    ],
    squeezerTopic:
      'Pitch one practical improvement for your team’s daily workflow in a meeting—explain the current pain point, your simple solution, and suggest testing it for one week.',
    paraphraseTip:
      'Không nhớ từ "centralize" hay "scattered"? Hãy nói: "messages are everywhere in different apps, so let\'s put everything in one place".',
  },

  // ================= VIETNAM (3 packs) =================
  {
    id: 'pack-vietnam-1',
    pillar: 'vietnam',
    stageTarget: 'stage3',
    title: 'Saigon Street Lunch & Iced Milk Coffee',
    inputScript:
      "If you're free around noon, let's skip the office cafeteria and grab a quick bite down the alley. There's a tiny family-run place that serves amazing broken rice with grilled pork and pickled veggies. Afterward, we can stop by my favorite sidewalk stand for a glass of Vietnamese iced milk coffee. What I love most about Saigon's coffee culture isn't just the taste, though—it's sitting on those low plastic stools for fifteen minutes while the city buzzes around you. The dark roast mixed with sweet condensed milk is bold, creamy, and definitely strong enough to wake you right up before afternoon meetings.",
    featuredChunkIds: ['chunk-vietnam-1a', 'chunk-vietnam-1b', 'chunk-vietnam-1c'],
    reflexQuestions: [
      'Where do you usually go when you only have 30 minutes for lunch?',
      'How would you describe cơm tấm (broken rice) to a visitor?',
      'What makes Vietnamese coffee taste different from Western coffee?',
      'Why do locals enjoy sitting on tiny sidewalk stools for coffee?',
      'If a friend hates bitter coffee, what local drink would you recommend?',
      'Invite a foreign colleague to grab lunch with you right now!',
    ],
    squeezerTopic:
      'Take a foreign friend on a mini lunch tour near your workplace: recommend your favorite local Vietnamese lunch dish and explain why Saigon coffee culture is so special.',
    paraphraseTip:
      'Bí tên món như "bì / chả / đồ chua"? Mô tả thành phần và vị: "thin strips of pork, steamed egg meatloaf, and sweet-sour carrots".',
  },
  {
    id: 'pack-vietnam-2',
    pillar: 'vietnam',
    stageTarget: 'stage4',
    title: 'Explaining Tet & Family Reunion Beyond Clichés',
    inputScript:
      "People often ask me what Tet actually feels like for locals, beyond the red envelopes and flower markets. Honestly, it's the one stretch all year where the whole country pauses so you can unwind and catch up with relatives you barely see. My favorite part is cooking a huge pot of braised pork and eggs while the kitchen smells like incense and fresh fruit. For me, Tet is more about slowing down than checking off formal traditions. We clean the house, visit grandparents, and swap silly childhood stories. It really feels like a fresh start for everyone before the busy months kick back in.",
    featuredChunkIds: ['chunk-vietnam-2a', 'chunk-vietnam-2b', 'chunk-vietnam-2c'],
    reflexQuestions: [
      'In one sentence, what does Tet actually mean to you personally?',
      'What happens to city streets in Vietnam during the first days of Tet?',
      'What is your favorite family food during Lunar New Year?',
      'Why do Vietnamese families clean the whole house right before Tet?',
      'What do you enjoy doing most when relatives gather together?',
      'How does life feel right after the Tet holiday ends?',
    ],
    squeezerTopic:
      'Explain what Tet really feels like to a missionary or foreign friend—skip textbook dates and focus on family atmosphere, food smells, and why people need that reset.',
    paraphraseTip:
      'Kẹt từ "thịt kho tàu" hay "tất niên"? Nói ngay: "slow-cooked pork with eggs in coconut juice" và "a big year-end family dinner".',
  },
  {
    id: 'pack-vietnam-3',
    pillar: 'vietnam',
    stageTarget: 'stage4',
    title: "Ho Chi Minh City's Energy, Traffic & Sudden Rain",
    inputScript:
      "Living in Ho Chi Minh City definitely takes some getting used to if you just arrived from a quieter town. The motorbike traffic looks chaotic at first, like a river that never stops flowing, yet everyone somehow reads each other's speed and merges smoothly. Then there's the rainy season—around three in the afternoon, dark clouds roll in and it'll pour down out of nowhere for forty minutes straight. Most locals just pull over, slip on a cheap poncho, or wait it out with a drink. Once you get the hang of the city's rhythm, though, that lively energy gets surprisingly addictive.",
    featuredChunkIds: ['chunk-vietnam-3a', 'chunk-vietnam-3b', 'chunk-vietnam-3c'],
    reflexQuestions: [
      'What shocks foreigners most during their first week in Saigon?',
      'How would you explain crossing a busy street in Vietnam to a newcomer?',
      'What is the weather like in the rainy season where you live?',
      'What do motorbike riders do when a sudden downpour hits?',
      'What is your favorite time of day in your city, and why?',
      'Give one practical tip to help a new expat enjoy life in Vietnam.',
    ],
    squeezerTopic:
      'Describe the daily rhythm of Ho Chi Minh City (or your hometown) to a newcomer—its traffic flow, sudden afternoon rain, and why locals still love living there.',
    paraphraseTip:
      'Quên từ "poncho" hay "flooded street"? Nói luôn: "a plastic rain coat you throw over your shoulders" và "water covering the road up to your ankles".',
  },

  // ================= CHURCH (3 packs) =================
  {
    id: 'pack-church-1',
    pillar: 'church',
    stageTarget: 'stage3',
    title: 'Welcoming a Missionary or Visitor After Service',
    inputScript:
      "Hey David, so glad you made it today! I noticed you moved here pretty recently—how are you settling in? The first few weeks in a new city can feel like a lot, especially figuring out groceries, traffic, and local food. Actually, a small group of us usually walk over to a nearby rice spot to grab lunch together after service. No rush at all, and you definitely don't need to bring anything. We'd love to have you join us so you can meet a few friendly faces and start to feel right at home here in Saigon.",
    featuredChunkIds: ['chunk-church-1a', 'chunk-church-1b', 'chunk-church-1c'],
    reflexQuestions: [
      'You see a new foreign visitor standing alone after service—how do you say hi?',
      'Ask naturally how they are adjusting to life in Vietnam.',
      'What part of living in Vietnam do you think is hardest at first?',
      'How do you invite them to Sunday lunch without making it awkward?',
      'Tell them briefly who else is coming to lunch today.',
      'Offer to help them with one practical thing this week (SIM card, food, etc.).',
    ],
    squeezerTopic:
      'Walk up to a foreign missionary or new guest right after Sunday service: greet them warmly, ask how they are settling in, and invite them to join your group for lunch.',
    paraphraseTip:
      'Ngại không biết hỏi gì tiếp sau "Where are you from?"? Hỏi về trải nghiệm gần đây: "What surprised you most about Saigon this week?" hoặc "Have you found a good coffee spot near your place?".',
  },
  {
    id: 'pack-church-2',
    pillar: 'church',
    stageTarget: 'stage4',
    title: 'Sharing What Church Community Means to You',
    inputScript:
      "To be honest, my church small group has become like a second family to me over the past couple of years. Most of us work long hours during the week, so meeting up on Sunday isn't just about sitting through a sermon. It's where we share real life over coffee, pray honestly, and walk through tough seasons together without pretending everything is fine. Even when I show up exhausted from deadlines, spending an hour singing, listening, and encouraging one another helps me recharge my spirit. Knowing people genuinely have your back makes a huge difference in a big, fast-moving city.",
    featuredChunkIds: ['chunk-church-2a', 'chunk-church-2b', 'chunk-church-2c'],
    reflexQuestions: [
      'What do you look forward to most on Sunday besides the sermon?',
      'Describe your small group or church friends in two natural sentences.',
      'How do people in your church support each other during hard weeks?',
      'How do you feel after spending time in worship and fellowship?',
      'What happens at your typical midweek or post-service meetup?',
      'Why does having a close community matter in a busy city?',
    ],
    squeezerTopic:
      'Share with a foreign friend over coffee why your church community means so much to you—describe what your small group actually does together and how it encourages you.',
    paraphraseTip:
      'Bí từ "thông công" (fellowship) hay "nhóm tế bào"? Nói tự nhiên: "spending time together after church to eat, share honestly, and pray for each other".',
  },
  {
    id: 'pack-church-3',
    pillar: 'church',
    stageTarget: 'stage4',
    title: 'How Personal Faith Helps Handle Work Stress',
    inputScript:
      "People at the office sometimes ask why I stay calm even when project deadlines pile up. Honestly, I still get stressed like anyone else, just maybe I recover faster now. When work gets overwhelming, stepping away at lunch to pray for five quiet minutes really shifts my perspective. My faith grounds me and reminds me that my worth isn't tied to how many tasks I finish in a day. Instead of panicking about next month's targets, I try to do solid, honest work and take things one day at a time. That quiet peace keeps me steady through busy weeks.",
    featuredChunkIds: ['chunk-church-3a', 'chunk-church-3b', 'chunk-church-3c'],
    reflexQuestions: [
      'What usually makes your weekdays feel stressful at work?',
      'What small midday habit helps you reset when you feel overwhelmed?',
      'How does your faith change the way you view mistakes or tight deadlines?',
      'Do you try to separate faith and work, or connect them?',
      'How would you encourage a tired coworker or friend in one sentence?',
      'What is one thing you are grateful for in your job right now?',
    ],
    squeezerTopic:
      'Share a short, genuine personal story with a friend at church about a stressful work week and how your faith helped you stay grounded and take things one day at a time.',
    paraphraseTip:
      'Không cần từ thần học cao siêu! Thay cho "sanctification" hay "providence", hãy nói: "God gently reminds me I don\'t have to carry everything alone".',
  },
];

export const SEED_MILESTONES: StageMilestone[] = [
  // Stage 3 (B1 — Speech Emergence)
  {
    id: 'ms-s3-1',
    stage: 3,
    titleVi: 'Phản xạ trả lời 6 câu hỏi đời thường trong vòng 3 giây mà không cần dịch thầm tiếng Việt trước',
    completed: false,
  },
  {
    id: 'ms-s3-2',
    stage: 3,
    titleVi: 'Chào hỏi và trò chuyện 5 phút với giáo sĩ hoặc bạn quốc tế sau giờ nhóm Chúa nhật không bị "đứng hình"',
    completed: false,
  },
  {
    id: 'ms-s3-3',
    stage: 3,
    titleVi: 'Báo cáo daily standup 60 giây tại công ty với dưới 2 lần khựng lâu',
    completed: false,
  },
  {
    id: 'ms-s3-4',
    stage: 3,
    titleVi: 'Diễn đạt được một món ăn hoặc thói quen Việt Nam bằng cách mô tả (paraphrase) khi quên từ vựng chính xác',
    completed: false,
  },

  // Stage 4 (B2 — Intermediate Fluency)
  {
    id: 'ms-s4-1',
    stage: 4,
    titleVi: 'Nói liên tục 90–120 giây về một vấn đề công việc và tự xoay xở đổi cách nói khi kẹt từ',
    completed: false,
  },
  {
    id: 'ms-s4-2',
    stage: 4,
    titleVi: 'Chia sẻ tự nhiên một câu chuyện đức tin hoặc lời làm chứng ngắn trong bữa trưa với bạn nước ngoài tại Hội thánh',
    completed: false,
  },
  {
    id: 'ms-s4-3',
    stage: 4,
    titleVi: 'Giải thích mạch lạc nét văn hóa Việt Nam (Tết, cà phê vỉa hè, giao thông) bằng câu nối tự nhiên thay vì kể rời rạc',
    completed: false,
  },
  {
    id: 'ms-s4-4',
    stage: 4,
    titleVi: 'Giải thích lý do trễ hạn lịch sự hoặc đề xuất cải tiến quy trình trong cuộc họp mà không cần đọc giấy chuẩn bị sẵn',
    completed: false,
  },

  // Stage 5 (C1/C2 — Advanced Fluency)
  {
    id: 'ms-s5-1',
    stage: 5,
    titleVi: 'Tham gia thoải mái cuộc trò chuyện nhóm 15–20 phút với người bản xứ/giáo sĩ ở tốc độ tự nhiên, bắt kịp cả khiếu hài hước',
    completed: false,
  },
  {
    id: 'ms-s5-2',
    stage: 5,
    titleVi: 'Ứng biến ngay lập tức trước các câu hỏi vặn hoặc phản biện bất ngờ trong cuộc họp bằng tiếng Anh',
    completed: false,
  },
  {
    id: 'ms-s5-3',
    stage: 5,
    titleVi: 'Diễn đạt được sắc thái cảm xúc tinh tế, niềm tin tâm linh và góc nhìn văn hóa với mức độ dịch thầm gần như bằng 0',
    completed: false,
  },
  {
    id: 'ms-s5-4',
    stage: 5,
    titleVi: 'Chuyển đổi linh hoạt giữa giọng điệu thân mật khi ăn trưa và văn phong chuyên nghiệp khi thảo luận công việc',
    completed: false,
  },
];
