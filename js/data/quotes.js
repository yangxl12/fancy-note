// =========================================================
// 科学思维名言库（中英双语）
// 分类：method 科学方法 / critical 批判性思维 / experiment 实验精神
//       reason 理性决策 / curiosity 求知与好奇 / uncertainty 概率与不确定性
// =========================================================

export const CATEGORIES = [
  { id: 'method', icon: 'flask' },
  { id: 'critical', icon: 'question' },
  { id: 'experiment', icon: 'tube' },
  { id: 'reason', icon: 'scale' },
  { id: 'curiosity', icon: 'compass' },
  { id: 'uncertainty', icon: 'dice' }
];

export const QUOTES = [
  /* ---------- 科学方法 ---------- */
  {
    id: 'q01',
    cat: 'method',
    zh: '若以确定开始，将以怀疑告终；若甘以怀疑开始，将以确定告终。',
    en: 'If a man will begin with certainties, he shall end in doubts; but if he will be content to begin with doubts, he shall end in certainties.',
    author: { zh: '弗朗西斯·培根', en: 'Francis Bacon' },
    work: { zh: '《沉思录》', en: 'Meditationes' }
  },
  {
    id: 'q02',
    cat: 'method',
    zh: '科学的方法，是大胆地猜想，再用精巧而严格的尝试去反驳它们。',
    en: 'The method of science is the method of bold conjectures and ingenious and severe attempts to refute them.',
    author: { zh: '卡尔·波普尔', en: 'Karl Popper' },
    work: { zh: '《客观知识》', en: 'Objective Knowledge' }
  },
  {
    id: 'q03',
    cat: 'method',
    zh: '任何可以想象的事件都无法反驳的理论，不是科学的。',
    en: 'A theory that is not refutable by any conceivable event is nonscientific.',
    author: { zh: '卡尔·波普尔', en: 'Karl Popper' },
    work: { zh: '《猜想与反驳》', en: 'Conjectures and Refutations' }
  },
  {
    id: 'q04',
    cat: 'method',
    zh: '我们的知识只能是有限的，而我们的无知必然是无限的。',
    en: 'Our knowledge can only be finite, while our ignorance must necessarily be infinite.',
    author: { zh: '卡尔·波普尔', en: 'Karl Popper' },
    work: { zh: '《猜想与反驳》', en: 'Conjectures and Refutations' }
  },
  {
    id: 'q05',
    cat: 'method',
    zh: '第一条原则是：你绝不能欺骗自己，而你自己正是最容易被骗的人。',
    en: 'The first principle is that you must not fool yourself — and you are the easiest person to fool.',
    author: { zh: '理查德·费曼', en: 'Richard Feynman' },
    work: { zh: '《别逗了，费曼先生》', en: "Surely You're Joking, Mr. Feynman!" }
  },
  {
    id: 'q06',
    cat: 'method',
    zh: '科学是对专家无知的信念。',
    en: 'Science is the belief in the ignorance of experts.',
    author: { zh: '理查德·费曼', en: 'Richard Feynman' },
    work: { zh: '《物理定律的本性》', en: 'The Character of Physical Law' }
  },
  {
    id: 'q07',
    cat: 'method',
    zh: '整个科学不过是日常思维的提炼。',
    en: 'The whole of science is nothing more than a refinement of everyday thinking.',
    author: { zh: '阿尔伯特·爱因斯坦', en: 'Albert Einstein' },
    work: { zh: '《物理学与实在》', en: 'Physics and Reality' }
  },
  {
    id: 'q08',
    cat: 'method',
    zh: '我们只能看到很短的前方，但那里已经有大量需要做的事。',
    en: 'We can only see a short distance ahead, but we can see plenty there that needs to be done.',
    author: { zh: '艾伦·图灵', en: 'Alan Turing' },
    work: { zh: '《计算机器与智能》', en: 'Computing Machinery and Intelligence' }
  },
  {
    id: 'q09',
    cat: 'method',
    zh: '科学中最令人兴奋的一句话，不是「尤里卡！」，而是「这有点奇怪……」。',
    en: "The most exciting phrase to hear in science is not 'Eureka!' but 'That's funny…'",
    author: { zh: '艾萨克·阿西莫夫', en: 'Isaac Asimov' },
    work: { zh: '随笔', en: 'Essays' }
  },
  {
    id: 'q10',
    cat: 'method',
    zh: '实验是科学向自然提出的问题，测量则是对自然回答的记录。',
    en: "An experiment is a question which science poses to Nature, and a measurement is the recording of Nature's answer.",
    author: { zh: '马克斯·普朗克', en: 'Max Planck' },
    work: { zh: '《科学自传》', en: 'Scientific Autobiography' }
  },
  {
    id: 'q11',
    cat: 'method',
    zh: '青蒿素是传统中医药献给世界的一份礼物。',
    en: 'Artemisinin is a gift from traditional Chinese medicine to the world.',
    author: { zh: '屠呦呦', en: 'Tu Youyou' },
    work: { zh: '诺贝尔奖演讲', en: 'Nobel Lecture' }
  },
  {
    id: 'q12',
    cat: 'method',
    zh: '知识、汗水、灵感、机遇——缺一不可。',
    en: 'Knowledge, sweat, inspiration and opportunity — you need them all.',
    author: { zh: '袁隆平', en: 'Yuan Longping' },
    work: { zh: '谈杂交水稻研究', en: 'On hybrid rice research' }
  },

  /* ---------- 批判性思维 ---------- */
  {
    id: 'q20',
    cat: 'critical',
    zh: '我只知道我一无所知。',
    en: 'I know that I know nothing.',
    author: { zh: '苏格拉底', en: 'Socrates' },
    work: { zh: '据柏拉图《申辩篇》', en: 'after Plato, Apology' }
  },
  {
    id: 'q21',
    cat: 'critical',
    zh: '若你想成为真正的真理追求者，一生中至少要有一次，尽可能地怀疑一切。',
    en: 'If you would be a real seeker after truth, it is necessary that at least once in your life you doubt, as far as possible, all things.',
    author: { zh: '勒内·笛卡尔', en: 'René Descartes' },
    work: { zh: '《哲学原理》', en: 'Principles of Philosophy' }
  },
  {
    id: 'q22',
    cat: 'critical',
    zh: '非凡的主张，需要非凡的证据。',
    en: 'Extraordinary claims require extraordinary evidence.',
    author: { zh: '卡尔·萨根', en: 'Carl Sagan' },
    work: { zh: '《暗淡蓝点》', en: 'Pale Blue Dot' }
  },
  {
    id: 'q23',
    cat: 'critical',
    zh: '有些天才曾被嘲笑，并不意味着所有被嘲笑的人都是天才。',
    en: 'The fact that some geniuses were laughed at does not imply that all who are laughed at are geniuses.',
    author: { zh: '卡尔·萨根', en: 'Carl Sagan' },
    work: { zh: '《布罗卡的脑》', en: "Broca's Brain" }
  },
  {
    id: 'q24',
    cat: 'critical',
    zh: '让你陷入麻烦的，往往不是你不知道的事，而是你确信不疑却并非如此的事。',
    en: "It ain't what you don't know that gets you into trouble. It's what you know for sure that just ain't so.",
    author: { zh: '马克·吐温', en: 'Mark Twain' },
    work: { zh: '（常被引用）', en: '(widely attributed)' }
  },
  {
    id: 'q25',
    cat: 'critical',
    zh: '学而不思则罔，思而不学则殆。',
    en: 'Learning without thought is labour lost; thought without learning is perilous.',
    author: { zh: '孔子', en: 'Confucius' },
    work: { zh: '《论语·为政》', en: 'Analects' }
  },
  {
    id: 'q26',
    cat: 'critical',
    zh: '受过教育的心智的标志，是能够思考一个观点而不接受它。',
    en: 'It is the mark of an educated mind to be able to entertain a thought without accepting it.',
    author: { zh: '亚里士多德', en: 'Aristotle' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q27',
    cat: 'critical',
    zh: '理性的人适应世界，不理性的人坚持让世界适应自己。因此，一切进步都依赖不理性的人。',
    en: 'The reasonable man adapts himself to the world: the unreasonable one persists in trying to adapt the world to himself. Therefore all progress depends on the unreasonable man.',
    author: { zh: '萧伯纳', en: 'George Bernard Shaw' },
    work: { zh: '《人与超人》', en: 'Man and Superman' }
  },
  {
    id: 'q28',
    cat: 'critical',
    zh: '在掌握数据之前就建立理论，是致命的错误。',
    en: 'It is a capital mistake to theorize before one has data.',
    author: { zh: '阿瑟·柯南·道尔', en: 'Arthur Conan Doyle' },
    work: { zh: '《血字的研究》', en: 'A Study in Scarlet' }
  },
  {
    id: 'q29',
    cat: 'critical',
    zh: '未经审视的人生不值得过。',
    en: 'The unexamined life is not worth living.',
    author: { zh: '苏格拉底', en: 'Socrates' },
    work: { zh: '据柏拉图《申辩篇》', en: 'after Plato, Apology' }
  },

  /* ---------- 实验精神 ---------- */
  {
    id: 'q40',
    cat: 'experiment',
    zh: '一切知识的检验标准，是实验。',
    en: 'The test of all knowledge is experiment.',
    author: { zh: '理查德·费曼', en: 'Richard Feynman' },
    work: { zh: '《费曼物理学讲义》', en: 'The Feynman Lectures on Physics' }
  },
  {
    id: 'q41',
    cat: 'experiment',
    zh: '生活中没有什么可怕的，只有需要被理解的。现在是去理解更多的时候，这样我们才能恐惧更少。',
    en: 'Nothing in life is to be feared, it is only to be understood. Now is the time to understand more, so that we may fear less.',
    author: { zh: '玛丽·居里', en: 'Marie Curie' },
    work: { zh: '《居里夫人文选》', en: 'Pierre Curie' }
  },
  {
    id: 'q42',
    cat: 'experiment',
    zh: '我被教导：进步的道路既不迅速，也不容易。',
    en: 'I was taught that the way of progress was neither swift nor easy.',
    author: { zh: '玛丽·居里', en: 'Marie Curie' },
    work: { zh: '《居里夫人传》', en: 'Marie Curie: A Biography' }
  },
  {
    id: 'q43',
    cat: 'experiment',
    zh: '在观察的领域，机会只偏爱有准备的头脑。',
    en: 'In the fields of observation chance favours only the prepared mind.',
    author: { zh: '路易·巴斯德', en: 'Louis Pasteur' },
    work: { zh: '索邦大学演讲', en: 'Address at the Sorbonne' }
  },
  {
    id: 'q44',
    cat: 'experiment',
    zh: '我一直努力让头脑保持自由：一旦事实与某个假说相悖——无论我多么钟爱它——就立刻放弃。',
    en: 'I have steadily endeavoured to keep my mind free so as to give up any hypothesis, however much beloved, as soon as facts are shown to be opposed to it.',
    author: { zh: '查尔斯·达尔文', en: 'Charles Darwin' },
    work: { zh: '《达尔文生平与书信》', en: 'Life and Letters' }
  },
  {
    id: 'q45',
    cat: 'experiment',
    zh: '但它确实在转。',
    en: 'And yet it moves.',
    author: { zh: '伽利略·伽利莱', en: 'Galileo Galilei' },
    work: { zh: '（传闻）', en: '(attributed)' }
  },
  {
    id: 'q46',
    cat: 'experiment',
    zh: '在科学问题上，一千个人的权威，也抵不上一个人谦逊的推理。',
    en: 'In questions of science, the authority of a thousand is not worth the humble reasoning of a single individual.',
    author: { zh: '伽利略·伽利莱', en: 'Galileo Galilei' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q47',
    cat: 'experiment',
    zh: '测量可测之物，并使不可测之物变得可测。',
    en: 'Measure what is measurable, and make measurable what is not so.',
    author: { zh: '伽利略·伽利莱', en: 'Galileo Galilei' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q48',
    cat: 'experiment',
    zh: '我没有失败，我只是找到了一万种行不通的方法。',
    en: "I have not failed. I've just found 10,000 ways that won't work.",
    author: { zh: '托马斯·爱迪生', en: 'Thomas Edison' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q49',
    cat: 'experiment',
    zh: '科学与日常生活不能、也不应该被分开。',
    en: 'Science and everyday life cannot and should not be separated.',
    author: { zh: '罗莎琳德·富兰克林', en: 'Rosalind Franklin' },
    work: { zh: '致父亲的信', en: 'Letter to her father' }
  },
  {
    id: 'q50',
    cat: 'experiment',
    zh: '知是行的主意，行是知的功夫。',
    en: 'Knowledge is the guide of action; action is the practice of knowledge.',
    author: { zh: '王阳明', en: 'Wang Yangming' },
    work: { zh: '《传习录》', en: 'Instructions for Practical Living' }
  },

  /* ---------- 理性决策 ---------- */
  {
    id: 'q60',
    cat: 'reason',
    zh: '人的理性行为由一把剪刀塑造：一片是任务环境的结构，另一片是行动者的计算能力。',
    en: 'Human rational behavior is shaped by scissors whose two blades are the structure of task environments and the computational capabilities of the actor.',
    author: { zh: '赫伯特·西蒙', en: 'Herbert Simon' },
    work: { zh: '《有限理性模型》', en: 'Models of Bounded Rationality' }
  },
  {
    id: 'q61',
    cat: 'reason',
    zh: '当你正在思考某件事时，它在生活中的重要性会被你高估。',
    en: 'Nothing in life is as important as you think it is, while you are thinking about it.',
    author: { zh: '丹尼尔·卡尼曼', en: 'Daniel Kahneman' },
    work: { zh: '《思考，快与慢》', en: 'Thinking, Fast and Slow' }
  },
  {
    id: 'q62',
    cat: 'reason',
    zh: '我们倾向于高估自己对世界的理解，低估偶然性在一切事情中的作用。',
    en: 'We are prone to overestimate how much we understand about the world and to underestimate the role of chance in everything.',
    author: { zh: '丹尼尔·卡尼曼', en: 'Daniel Kahneman' },
    work: { zh: '《思考，快与慢》', en: 'Thinking, Fast and Slow' }
  },
  {
    id: 'q63',
    cat: 'reason',
    zh: '反过来想，总是反过来想。',
    en: 'Invert, always invert.',
    author: { zh: '查理·芒格', en: 'Charlie Munger' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q64',
    cat: 'reason',
    zh: '风险来自不知道自己在做什么。',
    en: "Risk comes from not knowing what you're doing.",
    author: { zh: '沃伦·巴菲特', en: 'Warren Buffett' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q65',
    cat: 'reason',
    zh: '人类所有的问题，都源于人无法独自安静地坐在房间里。',
    en: "All of humanity's problems stem from man's inability to sit quietly in a room alone.",
    author: { zh: '布莱兹·帕斯卡', en: 'Blaise Pascal' },
    work: { zh: '《思想录》', en: 'Pensées' }
  },
  {
    id: 'q66',
    cat: 'reason',
    zh: '我们在想象中受的苦，往往多于现实。',
    en: 'We suffer more often in imagination than in reality.',
    author: { zh: '塞涅卡', en: 'Seneca' },
    work: { zh: '《道德书简》', en: 'Letters from a Stoic' }
  },
  {
    id: 'q67',
    cat: 'reason',
    zh: '如无必要，勿增实体。',
    en: 'Entities should not be multiplied beyond necessity.',
    author: { zh: '奥卡姆的威廉', en: 'William of Ockham' },
    work: { zh: '奥卡姆剃刀', en: "Ockham's razor" }
  },
  {
    id: 'q68',
    cat: 'reason',
    zh: '计划毫无价值，但规划是一切。',
    en: 'Plans are worthless, but planning is everything.',
    author: { zh: '德怀特·艾森豪威尔', en: 'Dwight D. Eisenhower' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q69',
    cat: 'reason',
    zh: '知人者智，自知者明。',
    en: 'One who knows others is wise; one who knows himself is enlightened.',
    author: { zh: '老子', en: 'Laozi' },
    work: { zh: '《道德经》', en: 'Tao Te Ching' }
  },
  {
    id: 'q70',
    cat: 'reason',
    zh: '习惯的锁链太轻时感觉不到，太重时已经挣不脱。',
    en: 'The chains of habit are too light to be felt until they are too heavy to be broken.',
    author: { zh: '沃伦·巴菲特', en: 'Warren Buffett' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q71',
    cat: 'reason',
    zh: '最重要的是，让最重要的事保持最重要。',
    en: 'The most important thing is to keep the most important thing the most important thing.',
    author: { zh: '史蒂芬·柯维', en: 'Stephen R. Covey' },
    work: { zh: '《高效能人士的七个习惯》', en: 'The 7 Habits of Highly Effective People' }
  },

  /* ---------- 求知与好奇 ---------- */
  {
    id: 'q80',
    cat: 'curiosity',
    zh: '重要的是不要停止提问。好奇心有其存在的理由。',
    en: 'The important thing is not to stop questioning. Curiosity has its own reason for existence.',
    author: { zh: '阿尔伯特·爱因斯坦', en: 'Albert Einstein' },
    work: { zh: '《生活》杂志访谈', en: 'LIFE magazine' }
  },
  {
    id: 'q81',
    cat: 'curiosity',
    zh: '我没有特殊的天赋，我只是充满激情地好奇。',
    en: 'I have no special talent. I am only passionately curious.',
    author: { zh: '阿尔伯特·爱因斯坦', en: 'Albert Einstein' },
    work: { zh: '致友人的信', en: 'Letter to a friend' }
  },
  {
    id: 'q82',
    cat: 'curiosity',
    zh: '我们能拥有的最美妙的体验，是神秘感。',
    en: 'The most beautiful experience we can have is the mysterious.',
    author: { zh: '阿尔伯特·爱因斯坦', en: 'Albert Einstein' },
    work: { zh: '《我的世界观》', en: 'The World as I See It' }
  },
  {
    id: 'q83',
    cat: 'curiosity',
    zh: '在某个地方，有某种不可思议的事物正等待被发现。',
    en: 'Somewhere, something incredible is waiting to be known.',
    author: { zh: '卡尔·萨根', en: 'Carl Sagan' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q84',
    cat: 'curiosity',
    zh: '我们是宇宙认识自身的一种方式。',
    en: 'We are a way for the cosmos to know itself.',
    author: { zh: '卡尔·萨根', en: 'Carl Sagan' },
    work: { zh: '《宇宙》', en: 'Cosmos' }
  },
  {
    id: 'q85',
    cat: 'curiosity',
    zh: '如果我看得更远，那是因为我站在巨人的肩膀上。',
    en: 'If I have seen further it is by standing on the shoulders of giants.',
    author: { zh: '艾萨克·牛顿', en: 'Isaac Newton' },
    work: { zh: '致胡克的信', en: 'Letter to Robert Hooke' }
  },
  {
    id: 'q86',
    cat: 'curiosity',
    zh: '人类带着五种感官探索周围的宇宙，并把这场冒险称为科学。',
    en: 'Equipped with five senses, humans explore the universe around them and call the adventure Science.',
    author: { zh: '埃德温·哈勃', en: 'Edwin Hubble' },
    work: { zh: '《星云的疆域》', en: 'The Nature of Science' }
  },
  {
    id: 'q87',
    cat: 'curiosity',
    zh: '好奇心是学习这根蜡烛上的灯芯。',
    en: 'Curiosity is the wick in the candle of learning.',
    author: { zh: '威廉·亚瑟·沃德', en: 'William Arthur Ward' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q88',
    cat: 'curiosity',
    zh: '对知识的投资，回报率最高。',
    en: 'An investment in knowledge pays the best interest.',
    author: { zh: '本杰明·富兰克林', en: 'Benjamin Franklin' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q89',
    cat: 'curiosity',
    zh: '科学的好处在于：无论你信不信，它都是真的。',
    en: "The good thing about science is that it's true whether or not you believe in it.",
    author: { zh: '尼尔·德格拉斯·泰森', en: 'Neil deGrasse Tyson' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },

  /* ---------- 概率与不确定性 ---------- */
  {
    id: 'q100',
    cat: 'uncertainty',
    zh: '所有模型都是错的，但其中一些是有用的。',
    en: 'All models are wrong, but some are useful.',
    author: { zh: '乔治·博克斯', en: 'George Box' },
    work: { zh: '《统计学的科学》', en: 'Empirical Model-Building' }
  },
  {
    id: 'q101',
    cat: 'uncertainty',
    zh: '我宁愿要无法回答的问题，也不要无法被质疑的答案。',
    en: "I would rather have questions that can't be answered than answers that can't be questioned.",
    author: { zh: '理查德·费曼', en: 'Richard Feynman' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q102',
    cat: 'uncertainty',
    zh: '无法预测离群值，就意味着无法预测历史的进程。',
    en: 'The inability to predict outliers implies the inability to predict the course of history.',
    author: { zh: '纳西姆·塔勒布', en: 'Nassim Nicholas Taleb' },
    work: { zh: '《黑天鹅》', en: 'The Black Swan' }
  },
  {
    id: 'q103',
    cat: 'uncertainty',
    zh: '有些事物从冲击中获益：它们在波动、随机、无序与压力中反而成长。',
    en: 'Some things benefit from shocks; they thrive and grow when exposed to volatility, randomness, disorder, and stressors.',
    author: { zh: '纳西姆·塔勒布', en: 'Nassim Nicholas Taleb' },
    work: { zh: '《反脆弱》', en: 'Antifragile' }
  },
  {
    id: 'q104',
    cat: 'uncertainty',
    zh: '不要把地图当成疆域。',
    en: "Don't confuse the map with the territory.",
    author: { zh: '阿尔弗雷德·科泽布斯基', en: 'Alfred Korzybski' },
    work: { zh: '《科学与健全的心智》', en: 'Science and Sanity' }
  },
  {
    id: 'q105',
    cat: 'uncertainty',
    zh: '我们知道的并不多，我们不知道的却浩瀚无边。',
    en: 'What we know is not much. What we do not know is immense.',
    author: { zh: '皮埃尔-西蒙·拉普拉斯', en: 'Pierre-Simon Laplace' },
    work: { zh: '（传闻）', en: '(attributed)' }
  },
  {
    id: 'q106',
    cat: 'uncertainty',
    zh: '你知道得越多，越会意识到自己不知道的有多少。',
    en: 'The more you know, the more you realize how much you don’t know.',
    author: { zh: '亚里士多德', en: 'Aristotle' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q107',
    cat: 'uncertainty',
    zh: '祸兮福之所倚，福兮祸之所伏。',
    en: 'Misfortune is where fortune lies; fortune is where misfortune hides.',
    author: { zh: '老子', en: 'Laozi' },
    work: { zh: '《道德经》', en: 'Tao Te Ching' }
  },
  {
    id: 'q108',
    cat: 'uncertainty',
    zh: '未来已经到来，只是分布不均。',
    en: 'The future is already here — it’s just not evenly distributed.',
    author: { zh: '威廉·吉布森', en: 'William Gibson' },
    work: { zh: '（常被引用）', en: '(attributed)' }
  },
  {
    id: 'q109',
    cat: 'uncertainty',
    zh: '投资者最大的问题——甚至最坏的敌人——很可能是他自己。',
    en: "The investor's chief problem — and even his worst enemy — is likely to be himself.",
    author: { zh: '本杰明·格雷厄姆', en: 'Benjamin Graham' },
    work: { zh: '《聪明的投资者》', en: 'The Intelligent Investor' }
  }
];

export const QUOTE_BY_ID = Object.fromEntries(QUOTES.map((q) => [q.id, q]));

export function quotesByCategory(cat) {
  return cat === 'all' ? QUOTES : QUOTES.filter((q) => q.cat === cat);
}

export function categoryCount(cat) {
  return quotesByCategory(cat).length;
}
