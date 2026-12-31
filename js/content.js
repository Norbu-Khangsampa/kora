// All health wording lives here, so it can be checked in one place.
// Every health claim carries the page it came from. Change wording only with a source.

const AHA = 'https://www.heart.org/en/health-topics/high-blood-pressure/';

export const SOURCES = {
  home: { name: 'American Heart Association: checking at home', url: AHA + 'understanding-blood-pressure-readings/monitoring-your-blood-pressure-at-home' },
  top10: { name: 'American Heart Association: 2025 guideline, 10 key facts', url: AHA + 'the-facts-about-high-blood-pressure/high-bp-top-10' },
  goal: { name: 'American Heart Association: 2025 guideline for doctors', url: 'https://professional.heart.org/en/science-news/2025-high-blood-pressure-guideline/top-things-to-know' },
  active: { name: 'American Heart Association: getting active', url: AHA + 'changes-you-can-make-to-manage-high-blood-pressure/getting-active-to-control-high-blood-pressure' },
  salt: { name: 'American Heart Association: the salt habit', url: AHA + 'changes-you-can-make-to-manage-high-blood-pressure/shaking-the-salt-habit-to-lower-high-blood-pressure' },
  sodium: { name: 'American Heart Association: how to reduce sodium', url: 'https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sodium/how-to-reduce-sodium' },
  myths: { name: 'American Heart Association: common myths', url: AHA + 'the-facts-about-high-blood-pressure/common-high-blood-pressure-myths' },
  lower: { name: 'American Heart Association: lowering high blood pressure (PDF)', url: 'https://www.heart.org/-/media/files/health-topics/answers-by-heart/how-can-i-reduce-high-blood-pressure.pdf' },
  guide: { name: 'American Heart Association: blood pressure guide (PDF)', url: 'https://www.heart.org/-/media/Files/Health-Topics/High-Blood-Pressure/BP-Health-Guide.pdf' },
  lesson: { name: 'American Heart Association: blood pressure lesson (PDF)', url: 'https://www.heart.org/-/media/Files/Health-Topics/High-Blood-Pressure/Do-It-Yourself-Blood-Pressure-Health-Lesson-With-Notes.pdf' },
  rules: { name: 'American Heart Association: why the measuring rules exist', url: 'https://www.heart.org/en/news/2024/06/25/the-rules-for-measuring-blood-pressure-and-why-they-exist' },
  signs: { name: 'American Heart Association: heart attack and stroke signs', url: 'https://www.heart.org/en/about-us/heart-attack-and-stroke-symptoms' },
  coffee: { name: 'American Heart Association: caffeine', url: 'https://newsroom.heart.org/facts/caffeine-and-cardiovascular-disease' },
  nepalSalt: { name: 'Salt survey in Nepal, 2024 (Nutrients)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11206565' },
  nepalFoods: { name: 'Nepal Health Research Council: salty foods', url: 'https://nhrc.gov.np/projects/evidence-of-dietary-intake-and-assessment-of-salt-concentration-in-commonly-consumed-foods-in-nepal' },
};

export const GOAL = { sys: 130, dia: 80 };        // below this. Source: goal
export const WALK_GOAL_MIN = 150;                 // per week. Source: active
export const WEIGHT_LOSS_GOAL = 0.05;             // Source: top10
export const EMERGENCY = { country: 'Nepal', number: '102', display: '102' }; // np.usembassy.gov/emergency-assistance

export const SYMPTOMS = ['Chest pain', 'Shortness of breath', 'Back pain', 'Numbness', 'Weakness', 'Change in vision', 'Difficulty speaking'];

// The emergency page, which can be opened without a reading. Sources: signs, home
export const HELP = {
  anyTitle: 'Whatever your blood pressure is',
  any: ['Chest pain or pressure', 'Shortness of breath', 'Sudden loss of balance or trouble walking', 'Sudden change in vision', 'One side of the face drooping or numb', 'One arm weak or numb', 'Trouble speaking'],
  anyText: 'Call an ambulance for any of these, even if they go away. If a car or taxi can get you to a hospital faster, ask someone to take you. Do not drive yourself.',
  highTitle: 'If the top number is above 180, or the bottom above 120',
  highText: 'Back pain, numbness or weakness with a reading this high also needs an ambulance. With no symptoms, rest for a minute and measure again. If it is still that high, contact your doctor right away.',
};

// Shown after saving a reading. One reading is never a verdict. Sources: home, top10, lesson
export const RESULT = {
  low: { label: 'Low', text: 'This is a low reading. If you feel dizzy or faint, or this keeps happening, tell your doctor soon. Do not stop any medicine without asking them.' },
  normal: { label: 'Normal', text: 'A normal reading. Keep doing what you are doing.' },
  elevated: { label: 'A little raised', text: 'Close to normal. Walking and less salt help here.' },
  stage1: { label: 'High', text: 'Above the goal. One reading is only a snapshot. Your weekly average matters more.' },
  stage2: { label: 'High', text: 'Well above the goal. One reading is no cause for alarm. If your average stays here, show it to your doctor.' },
  severe: { label: 'Very high', text: '' }, // never shown alone: the severe flow in app.js takes over
};

export const SEVERE = {
  title: 'This reading is very high',
  ask: 'Do you have any of these right now?',
  yes: 'Yes, I do',
  no: 'No, none of these',
  emergencyTitle: 'Get help now',
  emergencyText: 'Call an ambulance. Do not wait to see if it comes down. If a car or taxi can get you to a hospital faster, ask someone to take you. Do not drive yourself.',
  waitTitle: 'Rest, then check again',
  waitText: 'Sit quietly for at least one minute, then measure again.',
  stillTitle: 'Contact your doctor now',
  stillText: 'Two readings are very high. Contact your doctor or a hospital right away, even if you feel fine. If any of the symptoms start, call an ambulance.',
  source: 'home',
};

export const AVERAGE_NOTE = {
  none: 'Add a few readings and your average will show here.',
  few: 'A few more readings will make this average more useful.',
  goal: 'Your average is at the goal. This is what steady work looks like. Keep any medicine going unless your doctor changes it.',
  above: 'Above the goal of 130 over 80. Keep going, and share this with your doctor at your next visit.',
  high: 'Your average is still high. Show it to your doctor soon. Medicine and healthy habits work together.',
};

// Before a reading. Source: home
export const PREPARE = [
  'No coffee, tea or exercise in the last 30 minutes',
  'Empty your bladder',
  'Back supported, feet flat on the floor',
  'Cuff on bare upper arm, arm resting at heart level',
];
export const SIT = { minutes: 5, title: 'Sit quietly', text: 'Five minutes of quiet makes the reading truer. Put the phone down, breathe slowly, and do not talk.' };
export const SECOND = 'Wait one minute, then measure again. Two readings are better than one.';

export const SALT_HELP = 'The limit is about 1 teaspoon of salt for the whole day, counting what is already in your food.'; // top10

// The scene gains one thing at each step. `at` is beads lit in this round.
export const MILESTONES = [
  { at: 1, name: 'A butter lamp' },
  { at: 3, name: 'A second lamp' },
  { at: 7, name: 'The first prayer flags' },
  { at: 14, name: 'More prayer flags' },
  { at: 21, name: 'Saffron on the dome' },
  { at: 36, name: 'The first light of dawn' },
  { at: 54, name: 'The golden spire, halfway round' },
  { at: 72, name: 'Birds over the stupa' },
  { at: 90, name: 'Sunrise' },
  { at: 108, name: 'A full kora' },
];

// One each day, in order, then around again.
export const TIPS = [
  { t: 'Measure, walk, then coffee', b: 'Coffee and exercise raise blood pressure for a short time. Measure first, then walk, then enjoy your cup.', s: 'rules' },
  { t: 'Taste the dal first', b: 'Taste food before you add salt. Lemon, garlic, ginger and coriander give flavour without it.', s: 'salt' },
  { t: 'Walk so you can talk', b: 'A good pace lets you say short sentences, but not hold a long conversation.', s: 'active' },
  { t: 'Achar is mostly a salt question', b: 'Pickled foods are usually high in salt. Take a small spoon, not a second helping.', s: 'sodium' },
  { t: 'You may not feel it', b: 'High blood pressure usually has no signs. That is why you measure, even on good days.', s: 'lower' },
  { t: 'The number to beat is 130 over 80', b: 'Below this is the goal for most adults. Your doctor may set a different one for you.', s: 'goal' },
  { t: 'Salt in the pot counts too', b: 'In one Nepal survey, people ate about 13 g of salt a day. The advised limit is 5 g. Try cooking with a little less this week.', s: 'nepalSalt' },
  { t: 'Four and a half kilos', b: 'If you carry extra weight, losing about 5% can help lower blood pressure. At 90 kg, that is 4.5 kg.', s: 'top10' },
  { t: 'Instant noodles', b: 'Instant noodles are one of the salty foods in Nepal. If you have them, use only part of the packet of seasoning.', s: 'nepalFoods' },
  { t: 'Sitting still helps too', b: 'Meditation can lower the top number a little. The five quiet minutes before a reading are a good start.', s: 'guide' },
  { t: 'Dal is a good friend', b: 'Lentils and beans belong in a healthy eating plan for blood pressure. Go easy on the salt in them.', s: 'top10' },
  { t: 'Beer adds up', b: 'Less alcohol, or none, helps lower blood pressure. If you drink, two a day is the most for men.', s: 'lower' },
  { t: '150 minutes a week', b: 'That is 30 minutes on five days, or a little over 20 minutes every day.', s: 'active' },
  { t: 'Chicken, without the skin', b: 'Lean chicken fits a healthy plan. Keep red meat such as buff, sheep or yak for now and then.', s: 'lower' },
  { t: 'Feeling fine is not a reason to stop', b: 'If you are given medicine, keep taking it, even when readings improve. Ask your doctor before any change.', s: 'myths' },
  { t: 'Your arm matters', b: 'If your arm hangs down, a reading can be up to 20 points too high. Rest it on a table at heart level.', s: 'rules' },
  { t: 'More green on the plate', b: 'Greens, potatoes and tomatoes have potassium, which helps balance salt. Ask your doctor first if you have kidney problems.', s: 'sodium' },
  { t: 'Himalayan salt is still salt', b: 'Sea salt has as much sodium as table salt. A special salt is not a free pass.', s: 'myths' },
  { t: 'How much coffee?', b: 'Coffee can raise blood pressure for a while, more so if yours is already high. Ask your doctor how many cups suit you.', s: 'coffee' },
  { t: 'Dried and smoked meat', b: 'Cured and smoked foods tend to be salty. Choose fresh meat most days.', s: 'sodium' },
  { t: 'Hold your tongue', b: 'Talking during a reading can push it up. Stay quiet until the cuff lets go.', s: 'rules' },
  { t: 'Do you snore?', b: 'Sleep apnea can raise blood pressure. If you snore loudly or wake up tired, tell your doctor.', s: 'top10' },
  { t: 'Walk with someone', b: 'A friend or your family makes it easier to keep going.', s: 'active' },
  { t: 'Your taste will change', b: 'After some weeks with less salt, many people start to like it, and old favourites taste too salty.', s: 'sodium' },
  { t: 'Bring your cuff to the doctor', b: 'Ask them to check it against theirs once a year. A cuff of the wrong size gives wrong numbers.', s: 'home' },
  { t: 'About low-sodium salt', b: 'Salt with potassium helps some people. It can be risky with kidney disease or some medicines, so ask first.', s: 'lower' },
  { t: 'Sit less', b: 'Along with your walk, get up and move through the day.', s: 'active' },
  { t: 'Soup and broth', b: 'Broth, soup and soy sauce tend to be salty. Leave some of the liquid in the bowl.', s: 'sodium' },
];

// For the next checkup. Questions, not advice.
export const DOCTOR_QUESTIONS = [
  'What blood pressure goal is right for me?',
  'Do I need medicine now? What should I expect from it?',
  'How often should I measure at home, and when should I call you?',
  'Should we check my kidneys, blood sugar and cholesterol?',
  'Could sleep apnea be part of this?',
  'Is low-sodium salt safe for me?',
  'Is my cuff the right size, and does it match yours?',
];

export const DISCLAIMER = 'Kora helps you keep healthy habits and a record. It does not diagnose or treat. Your doctor decides about medicine.';
