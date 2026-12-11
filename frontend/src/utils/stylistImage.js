const imagePath = (fileName) => `/assets/images/${fileName}`;

export const NAMED_STYLIST_IMAGES = {
  aarohi: imagePath('designer-aarohi.jpg'),
  sneha: imagePath('designer-sneha.jpg'),
  sana: imagePath('designer-sneha.jpg'),
  rohan: imagePath('designer-rohan.jpg'),
  diya: imagePath('designer-diya.jpg'),
  ananya: imagePath('designer-ananya.jpg'),
  kabir: imagePath('designer-kabir.jpg'),
  meera: imagePath('designer-meera.jpg'),
  arjun: imagePath('designer-arjun.jpg'),
  priya: imagePath('designer-priya.jpg'),
  dev: imagePath('designer-dev.jpg'),
  aisha: imagePath('designer-aisha.jpg'),
  vikram: imagePath('designer-vikram.jpg'),
};

const EXTRA_MALE_STYLIST_IMAGES = [
  imagePath('designer-male-1.jpg'),
  imagePath('designer-male-2.jpg'),
];

const EXTRA_FEMALE_STYLIST_IMAGES = [
  imagePath('designer-female-1.jpg'),
  imagePath('designer-female-2.jpg'),
];

// Extra portraits are listed first so live/newly registered stylists do not collide with demo stylists.
export const MALE_STYLIST_IMAGES = [
  ...EXTRA_MALE_STYLIST_IMAGES,
  imagePath('designer-rohan.jpg'),
  imagePath('designer-arjun.jpg'),
  imagePath('designer-kabir.jpg'),
  imagePath('designer-dev.jpg'),
  imagePath('designer-vikram.jpg'),
];

export const FEMALE_STYLIST_IMAGES = [
  ...EXTRA_FEMALE_STYLIST_IMAGES,
  imagePath('designer-aarohi.jpg'),
  imagePath('designer-sneha.jpg'),
  imagePath('designer-diya.jpg'),
  imagePath('designer-ananya.jpg'),
  imagePath('designer-meera.jpg'),
  imagePath('designer-priya.jpg'),
  imagePath('designer-aisha.jpg'),
];

const MALE_NAMES = new Set([
  'arjun', 'rohan', 'kabir', 'dev', 'vikram', 'tharun', 'tarun', 'karan', 'praveen', 'rahul',
  'aditya', 'siddharth', 'sid', 'nikhil', 'varun', 'pranav', 'harsha', 'ravi', 'vijay', 'ajay',
  'suresh', 'ramesh', 'mahesh', 'ganesh', 'kiran', 'raj', 'rajesh', 'vivek', 'akash', 'ankit',
  'amit', 'sumit', 'rohit', 'mohit', 'sahil', 'yash', 'aman', 'ishaan', 'kunal', 'gaurav',
  'manish', 'nithin', 'nitin', 'naveen', 'charan', 'teja', 'vishnu', 'krishna', 'shiva',
  'surya', 'chaitanya', 'abhishek', 'harsh', 'harshvardhan', 'ayush', 'tushar', 'sanjay',
  'deepak', 'ashish', 'mayank', 'pavan', 'pawan', 'kalyan', 'vamsi', 'vamshi', 'srikanth',
  'karthik', 'kartik', 'lokesh', 'madhav', 'manoj', 'naresh', 'prakash', 'prashanth', 'raghu',
  'rakesh', 'sachin', 'sandeep', 'satish', 'shyam', 'srinivas', 'sudheer', 'sunny', 'uday',
  'venkat', 'vinay', 'vishal', 'yuvaraj', 'zaid', 'ayaan', 'armaan', 'farhan', 'imran',
  'omer', 'omar', 'sameer', 'zayn', 'liam', 'noah', 'oliver', 'ethan', 'james', 'daniel',
  'alex', 'david', 'john', 'michael', 'ryan', 'kevin', 'adam', 'nathan', 'lucas', 'mason',
  'siddhu', 'bharath', 'bharat', 'dinesh', 'gowtham', 'gautam', 'hemant', 'jagadeesh',
  'jay', 'jayanth', 'koushik', 'kaushik', 'manikanta', 'mohan', 'murali', 'nikesh', 'nithesh',
  'phani', 'pradeep', 'pramod', 'praneeth', 'prashant', 'prem', 'raghav', 'raju', 'ram',
  'ranjit', 'rohith', 'sai', 'saikiran', 'saikumar', 'saitharun', 'saitarun', 'saiteja',
  'sathwik', 'satvik', 'shankar', 'sharath', 'shashi', 'shekhar', 'shiva', 'shravan',
  'subhash', 'suhas', 'sunil', 'surya', 'swapnil', 'varma', 'vasu', 'veera', 'venkatesh',
  'vijay', 'vikas', 'vinod', 'vivek', 'yashwanth', 'yogesh',
]);

const FEMALE_NAMES = new Set([
  'aarohi', 'sneha', 'sana', 'diya', 'ananya', 'meera', 'priya', 'aisha', 'aanya', 'zara',
  'mira', 'neha', 'pooja', 'kavya', 'divya', 'shreya', 'shruti', 'anita', 'sunita', 'geetha',
  'sita', 'lakshmi', 'radha', 'rani', 'rekha', 'deepika', 'alia', 'katrina', 'nisha', 'ritika',
  'swathi', 'swati', 'sowmya', 'harshitha', 'harika', 'keerthi', 'kirthi', 'bhavana', 'sahithi',
  'sanjana', 'tanvi', 'aditi', 'akanksha', 'isha', 'ishita', 'kajal', 'khushi', 'komal', 'kriti',
  'manasa', 'meghana', 'mounika', 'nandini', 'nikita', 'padma', 'pallavi', 'pavani', 'pragathi',
  'priyanka', 'ramya', 'rashmi', 'revathi', 'roshni', 'ruchi', 'sakshi', 'saranya', 'shilpa',
  'siri', 'sindhu', 'smita', 'sonali', 'sravani', 'srija', 'supriya', 'swapna', 'tara', 'trisha',
  'uma', 'vaishnavi', 'vandana', 'varsha', 'vasavi', 'vidya', 'yamini', 'sophia', 'emma',
  'olivia', 'ava', 'mia', 'chloe', 'emily', 'hannah', 'claire', 'elena', 'maya', 'nora', 'lara',
  'alekhya', 'amrutha', 'anjali', 'anu', 'anusha', 'archana', 'bhargavi', 'chandana', 'chitra',
  'deepthi', 'gayathri', 'hima', 'indira', 'jahnavi', 'jhanvi', 'jyothi', 'kalyani', 'kanika',
  'kavitha', 'krishna', 'lavanya', 'lekha', 'madhavi', 'madhuri', 'mahima', 'manisha', 'meena',
  'monika', 'navya', 'neelima', 'niharika', 'padmini', 'prathyusha', 'prerana', 'radhika',
  'rajeswari', 'ramadevi', 'roopa', 'sadhana', 'sahana', 'saipriya', 'sailakshmi', 'shailaja',
  'shalini', 'shanthi', 'shivani', 'shravani', 'shweta', 'sindhura', 'sirisha', 'sloka', 'smriti',
  'snehitha', 'soujanya', 'spandana', 'srilakshmi', 'sruthi', 'sujata', 'sumathi', 'sushma',
  'swetha', 'tejaswi', 'tulsi', 'usha', 'vani', 'vasudha', 'veena', 'vimala', 'vyshnavi',
]);

const FEMALE_IMAGE_RE = /designer-(?:aarohi|sneha|diya|ananya|meera|priya|aisha|female-\d+)|aarohi-portrait/i;
const MALE_IMAGE_RE = /designer-(?:rohan|kabir|arjun|dev|vikram|male-\d+)/i;
const LEGACY_PLACEHOLDER_STYLIST_RE = /^\/images\/(?:designer-|aarohi-portrait)/i;

function nameTokens(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function stableHash(input) {
  const str = String(input || '');
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Infers whether a stylist is male or female from explicit metadata or name tokens.
 */
export function inferStylistGender(stylist) {
  if (!stylist) return null;
  const explicit = String(stylist.gender || '').trim().toLowerCase();
  if (explicit === 'male' || explicit === 'm' || explicit === 'boy') return 'male';
  if (explicit === 'female' || explicit === 'f' || explicit === 'girl') return 'female';

  const tokens = nameTokens(stylist.name);
  const fullJoined = tokens.join('');
  if (FEMALE_NAMES.has(fullJoined)) return 'female';

  let foundMale = false;
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    // Skip 'sai' alone first if there is another more specific given name token
    if (token === 'sai' && tokens.length > 1) continue;
    if (FEMALE_NAMES.has(token)) return 'female';
    if (MALE_NAMES.has(token)) foundMale = true;
  }
  if (foundMale || tokens.includes('sai')) return 'male';

  const hintText = `${stylist.title || ''} ${(stylist.specializations || []).join(' ')}`.toLowerCase();
  if (/\b(?:groom|sherwani)\b/.test(hintText) && !/\bbridal\b/.test(hintText)) return 'male';
  if (/\b(?:women'?s styling|bridal|saree|lehenga)\b/.test(hintText) && !/\bmen'?s\b/.test(hintText)) return 'female';
  return null;
}

function findNamedPortrait(stylist) {
  for (const token of nameTokens(stylist?.name)) {
    if (NAMED_STYLIST_IMAGES[token]) {
      return NAMED_STYLIST_IMAGES[token];
    }
  }
  return '';
}

function isWrongGenderAsset(imageUrl, gender) {
  if (!imageUrl || !gender) return false;
  if (gender === 'male') return FEMALE_IMAGE_RE.test(imageUrl);
  if (gender === 'female') return MALE_IMAGE_RE.test(imageUrl);
  return false;
}

/**
 * Returns the portrait URL for a single stylist, strictly matching gender when
 * using fallback or default portraits and keeping identity consistent across views.
 */
export function resolveStylistImage(stylist, usedImages = null) {
  if (!stylist) return FEMALE_STYLIST_IMAGES[0];
  const gender = inferStylistGender(stylist);
  const rawImage = typeof stylist.image === 'string' && stylist.image.trim()
    ? stylist.image.trim()
    : (typeof stylist.avatar === 'string' && stylist.avatar.trim() ? stylist.avatar.trim() : '');

  if (
    rawImage
    && !LEGACY_PLACEHOLDER_STYLIST_RE.test(rawImage)
    && !isWrongGenderAsset(rawImage, gender)
    && (!usedImages || !usedImages.has(rawImage))
  ) {
    return rawImage;
  }

  const namedImage = findNamedPortrait(stylist);
  if (namedImage && (!usedImages || !usedImages.has(namedImage))) {
    return namedImage;
  }

  const extraPool = gender === 'male' ? EXTRA_MALE_STYLIST_IMAGES : EXTRA_FEMALE_STYLIST_IMAGES;
  const fullPool = gender === 'male' ? MALE_STYLIST_IMAGES : FEMALE_STYLIST_IMAGES;
  const seed = stylist.id || stylist.name || '';
  const extraIdx = stableHash(seed) % extraPool.length;
  const preferredExtra = extraPool[extraIdx];

  if (!usedImages || !usedImages.has(preferredExtra)) {
    return preferredExtra;
  }

  const unusedExtra = extraPool.find((candidate) => !usedImages.has(candidate));
  if (unusedExtra) return unusedExtra;

  const unused = fullPool.find((candidate) => !usedImages.has(candidate));
  if (unused) return unused;

  return fullPool[stableHash(seed) % fullPool.length];
}

/**
 * Assigns unique, gender-matched portrait images to a list of stylists so no two
 * stylists repeat the same image and male/female names always receive matching portraits.
 */
export function ensureUniqueStylistImages(stylists) {
  if (!Array.isArray(stylists)) return [];
  const usedImages = new Set();
  const assigned = new Array(stylists.length);

  // Pass 1: preserve uploaded portraits and reserve exact named demo portraits first
  stylists.forEach((stylist, index) => {
    const gender = inferStylistGender(stylist);
    const rawImage = typeof stylist.image === 'string' && stylist.image.trim()
      ? stylist.image.trim()
      : (typeof stylist.avatar === 'string' && stylist.avatar.trim() ? stylist.avatar.trim() : '');
    const explicitValid = rawImage
      && !LEGACY_PLACEHOLDER_STYLIST_RE.test(rawImage)
      && !isWrongGenderAsset(rawImage, gender)
      && !usedImages.has(rawImage)
      ? rawImage
      : '';
    const candidate = explicitValid || findNamedPortrait(stylist);

    if (candidate && !usedImages.has(candidate)) {
      usedImages.add(candidate);
      assigned[index] = { ...stylist, cardImage: candidate };
    }
  });

  // Pass 2: assign remaining stylists strictly from their gender pool
  stylists.forEach((stylist, index) => {
    if (assigned[index]) return;
    const cardImage = resolveStylistImage(stylist, usedImages);
    if (cardImage) usedImages.add(cardImage);
    assigned[index] = { ...stylist, cardImage };
  });

  return assigned;
}
