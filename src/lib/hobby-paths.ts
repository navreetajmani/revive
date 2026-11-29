import type { HobbyAssessment, ProjectRecord } from './revive-types'

/**
 * Hobby categories, their starting-point checks and project libraries.
 *
 * Every category asks about skill level, what someone has used before, which
 * basics feel comfortable, what they've explored, and which mediums they'd
 * like to try now. Each category has Easy, Medium and Hard projects, and every
 * project is broken into small timed steps with a tip and a reassuring note.
 */

export type Step = { title: string; minutes: number; skill: string; tip: string }
/** 1 = Easy, 2 = Medium, 3 = Hard */
export type Difficulty = 1 | 2 | 3
export type Project = {
  id: string
  title: string
  focus: string
  subject?: string
  level: Difficulty
  summary: string
  steps: Step[]
}

type StepTuple = [title: string, minutes: number, skill: string, tip: string]
type ProjectDef = Omit<Project, 'steps'> & { steps: StepTuple[] }

export type HobbyGuide = {
  key: string
  levelQuestion: string
  levelDetails: [string, string, string, string]
  mediumQuestion: string
  mediums: string[]
  skillsQuestion: string
  skills: string[]
  exploredQuestion: string
  explored: string[]
  tryQuestion: string
  projects: Project[]
}

export const LEVEL_LABELS = ['Starting fresh', 'I know the basics', "I've finished a few pieces", 'Confident — challenge me']
export const DIFFICULTIES = ['Easy', 'Medium', 'Hard'] as const
export const SURPRISE = 'Surprise me'

const p = (id: string, title: string, focus: string, level: Difficulty, summary: string, steps: StepTuple[], subject?: string): ProjectDef => ({
  id, title, focus, level, summary, steps, subject,
})

type GuideDef = Omit<HobbyGuide, 'projects'> & { projects: ProjectDef[] }

const guides: GuideDef[] = [
  {
    key: 'Painting & Drawing',
    levelQuestion: 'Where are you with drawing and painting today?',
    levelDetails: ["It's been years, or I'm brand new", 'I can sketch and fill in colour', "I've finished a few paintings or drawings", 'I want to push my style and technique'],
    mediumQuestion: 'Which mediums have you used before?',
    mediums: ['Pencil & graphite', 'Watercolor', 'Acrylic', 'Ink & pens', 'Charcoal', 'Coloured pencils', 'Gouache', 'Digital'],
    skillsQuestion: 'Which of these basics feel comfortable?',
    skills: ['Drawing basic shapes', 'Shading light & shadow', 'Mixing colours', 'Perspective', 'Proportions', 'Wet-on-wet washes', 'Layering & glazing'],
    exploredQuestion: 'What have you enjoyed drawing or painting?',
    explored: ['Landscapes', 'Portraits', 'Still life', 'Botanicals', 'Animals', 'Urban sketching', 'Abstract'],
    tryQuestion: 'Which mediums would you like to try now?',
    projects: [
      p('art-wc-clouds', 'Paint soft clouds in watercolor', 'Watercolor', 1, 'Learn the lift-and-blot trick that makes skies look effortless.', [
        ['Make a swatch strip of your blues and greys', 6, 'knowing what your palette can do', 'Label each swatch — future you will thank you.'],
        ['Wet the sky and drop in blue', 8, 'wet-on-wet skies', "Leave white gaps — that's where your clouds live."],
        ['Lift out cloud shapes with a tissue', 10, 'lifting paint for soft edges', 'Scrunch the tissue and press gently; twist it for fluffier shapes.'],
        ['Add soft grey shadows underneath', 10, 'giving clouds volume', 'Blue plus a touch of orange makes a lovely cloud grey.'],
      ], 'Landscapes'),
      p('art-pencil-shapes', 'Sketch everyday objects with simple shapes', 'Pencil & graphite', 1, 'See the circles, boxes and cylinders hiding in everything.', [
        ['Draw ten cups, fast', 8, 'seeing simple shapes in objects', 'Circles, ellipses and cylinders hide everywhere.'],
        ['Break a mug into basic shapes', 10, 'building drawings from basic forms', 'Draw lightly first; commit later.'],
        ['Shade it with three values', 10, 'shading light and shadow', 'Light, middle, dark. Squint to see them.'],
        ['Arrange three objects and sketch them', 15, 'composing a small still life', 'Overlap the objects to make the scene feel real.'],
      ], 'Still life'),
      p('art-wc-landscape', 'Learn to paint a landscape in watercolor', 'Watercolor', 2, 'Sky, hills and foreground — a complete little landscape in five gentle steps.', [
        ['Sketch a simple three-layer composition', 8, 'planning a landscape', "Sky, distant hills, foreground. That's all you need."],
        ['Paint the sky with soft clouds', 10, 'painting soft, believable clouds', 'Keep the sky lighter than you think it should be.'],
        ['Paint distant hills in cool, pale blues', 10, 'creating depth with colour', 'Things far away look paler and bluer.'],
        ['Add a warm, detailed foreground', 12, 'layering warm and cool colours', 'Let the first layer dry fully before adding grass marks.'],
        ['Finish with tiny details and a signature', 8, 'knowing when to stop', 'Three tiny details beat thirty. Then sign it!'],
      ], 'Landscapes'),
      p('art-ink-urban', 'An urban sketch in ink and wash', 'Ink & pens', 2, 'Capture a street corner with lines and a splash of colour.', [
        ['Find your eye level and horizon line', 6, 'basic perspective', 'The horizon is always at your eye height.'],
        ['Sketch a building from a window or photo', 15, 'drawing in perspective', 'Lines above your eyes slope down; below, they slope up.'],
        ['Ink the main lines', 12, 'confident ink lines', 'Wobbly lines add charm. Keep going.'],
        ['Add a loose watercolor wash', 12, 'combining ink and colour', 'Let the colour wander outside the lines.'],
      ], 'Urban sketching'),
      p('art-pencil-portrait', 'Draw a portrait from a photo', 'Pencil & graphite', 3, 'Proportions first, details last — a calm way into faces.', [
        ['Map the face with guidelines', 10, 'proportions of the face', 'Eyes sit halfway down the head — lower than you think.'],
        ['Block in the features lightly', 15, 'placing features accurately', "Measure with your pencil held at arm's length."],
        ['Shade the big shadow shapes', 15, 'modelling form in a face', 'Ignore details; get the shadow shapes right first.'],
        ['Refine the eyes, then step back', 12, 'finishing with focus', 'Put your sharpest detail where you want people to look.'],
      ], 'Portraits'),
      p('art-acrylic-sunset', 'Paint a glowing sunset over the sea in acrylic', 'Acrylic', 3, 'Blend a glowing sky and catch the light on the water.', [
        ['Tape a level horizon and tone the canvas', 8, 'preparing a canvas', 'A warm pink underlayer makes every colour glow.'],
        ['Blend a sunset gradient', 15, 'blending acrylic smoothly', 'Work wet-into-wet quickly; acrylic dries fast.'],
        ['Paint the sea with darker, cooler strokes', 12, 'painting water', 'Horizontal strokes only — water lies flat.'],
        ['Add the sun glow and glimmers', 12, 'painting light', 'Dab pale yellow-white where the sun hits the water.'],
      ], 'Landscapes'),
    ],
  },
  {
    key: 'Music',
    levelQuestion: 'Where are you with playing music today?',
    levelDetails: ['I barely remember where my fingers go', 'I know a few chords or notes', 'I can play a few full songs', 'I want to learn harder pieces'],
    mediumQuestion: 'Which instruments have you played?',
    mediums: ['Guitar', 'Piano & keys', 'Ukulele', 'Drums', 'Violin', 'Flute'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Reading chords', 'Reading sheet music', 'Keeping a steady rhythm', 'Playing by ear', 'Switching chords smoothly', 'Basic scales'],
    exploredQuestion: 'What kind of music have you played?',
    explored: ['Pop & rock', 'Classical', 'Folk & acoustic', 'Jazz & blues', 'Film & game music', 'Bollywood'],
    tryQuestion: 'Which instruments would you like to play now?',
    projects: [
      p('music-guitar-chords', 'Wake up your fingers: four essential chords', 'Guitar', 1, 'G, C, D and Em — enough for hundreds of songs.', [
        ['Tune up and stretch your fingers', 5, 'getting comfortable with the instrument', 'Use a free tuner app; slow and steady.'],
        ['Learn G and C', 10, 'clean chord shapes', 'Press just behind the fret, not on top of it.'],
        ['Add D and Em', 10, 'building a chord vocabulary', 'Strum each string one by one to check for buzzing.'],
        ['Switch between them to a slow beat', 10, 'switching chords smoothly', 'Move your fingers together as one shape.'],
      ], 'Pop & rock'),
      p('music-piano-chords', 'Accompany a song with piano chords', 'Piano & keys', 2, 'Broken chords that make any song sound lush.', [
        ['Learn C, F, G and Am triads', 10, 'building triads', 'Every other white key: skip, play, skip, play.'],
        ['Play them as broken chords', 10, 'smooth accompaniment', 'Bottom, middle, top, middle — like a gentle wave.'],
        ['Add the bass note with your left hand', 12, 'two-hand coordination', 'Left hand plays only the chord name note.'],
        ['Play along with a favourite song', 15, 'playing with a recording', 'Slow the track down to 75% if you need to.'],
      ], 'Pop & rock'),
      p('music-ear', 'Learn a song by ear', 'Guitar', 3, 'Train your ear to find melodies on your own.', [
        ['Hum the melody until you know it cold', 6, 'internalising melody', "If you can't hum it, you can't play it."],
        ['Find the first note by trial', 10, 'pitch matching', 'Play a note, hum it, compare. Up or down?'],
        ['Work out the melody phrase by phrase', 20, 'playing by ear', 'Melodies mostly move by small steps.'],
        ['Guess the chords underneath', 15, 'hearing harmony', 'Try the I, IV and V chords of the key first.'],
      ], 'Film & game music'),
    ],
  },
  {
    key: 'Singing',
    levelQuestion: 'How does singing feel for you right now?',
    levelDetails: ['Only in the shower, if that', 'I sing along and mostly stay in tune', "I've performed or sung in a choir", 'I want real vocal technique'],
    mediumQuestion: 'Where have you sung before?',
    mediums: ['Pop & musicals', 'Choir', 'Karaoke', 'Classical', 'Folk', 'Harmonies'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Breathing from the belly', 'Staying in tune', 'Knowing my range', 'Singing in front of others', 'Holding long notes', 'Harmonising'],
    exploredQuestion: 'What have you loved singing?',
    explored: ['Musical theatre', 'Pop ballads', 'Soul & R&B', 'Folk songs', 'Bollywood', 'Lullabies'],
    tryQuestion: 'What would you like to sing now?',
    projects: [
      p('sing-voice', 'Find your comfortable singing voice', 'Pop & musicals', 1, 'Breath, range and one brave verse.', [
        ['Breathe low and slow', 6, 'breath support', 'Hand on your belly — it should move, not your shoulders.'],
        ['Hum gentle sirens up and down', 8, 'warming up your voice', 'Easy and quiet. Nothing should strain.'],
        ['Find your comfortable range', 10, 'knowing your range', 'Note the lowest and highest notes that feel easy.'],
        ['Sing one verse you love', 10, 'singing with confidence', "Pick a key that suits you. It's allowed."],
      ], 'Pop ballads'),
      p('sing-harmony', 'Sing a simple harmony line', 'Harmonies', 2, 'Hold your own note while the melody goes on.', [
        ['Learn the melody of a round', 10, 'learning a melody', '"Row, Row, Row Your Boat" is a perfect start.'],
        ['Sing a third above the melody', 12, 'harmonising', 'Start on the note two steps up and follow its shape.'],
        ['Sing harmony over a recording', 15, 'holding your own line', 'One ear on the track, one on yourself.'],
      ], 'Folk songs'),
      p('sing-performance', 'Record a polished one-song performance', 'Pop & musicals', 3, 'Shape a song with dynamics, emotion and a confident finish.', [
        ['Mark breaths and loud/soft moments on the lyrics', 10, 'planning a performance', 'Breathe at the ends of phrases, not mid-word.'],
        ['Practise the hardest line slowly', 15, 'vocal precision', 'Slow it right down, then bring it back up to speed.'],
        ['Sing the whole song with feeling', 12, 'expressive singing', 'Think about who you are singing to.'],
        ['Record it and listen back kindly', 10, 'self-review', 'Note two things you loved before one thing to fix.'],
      ], 'Musical theatre'),
    ],
  },
  {
    key: 'Reading',
    levelQuestion: 'Where are you with reading for fun?',
    levelDetails: ["I haven't finished a book in ages", 'I read a few pages now and then', 'I read a few books a year', 'I want to read deeper or harder books'],
    mediumQuestion: 'How have you read before?',
    mediums: ['Paperbacks', 'E-reader', 'Audiobooks', 'Comics & graphic novels', 'Book club'],
    skillsQuestion: 'Which of these feel true?',
    skills: ['Reading for 30 minutes', 'Finishing books I start', 'Remembering what I read', 'Reading before bed', 'Talking about books'],
    exploredQuestion: 'Which genres have you loved?',
    explored: ['Fantasy & sci-fi', 'Mystery & thriller', 'Romance', 'Literary fiction', 'Memoir', 'History & science'],
    tryQuestion: 'How would you like to read now?',
    projects: [
      p('read-cosy', 'Fall back in love with reading', 'Paperbacks', 1, 'A short, fun book and fifteen cosy minutes.', [
        ['Pick a short book you are excited about', 8, 'choosing books you enjoy', 'Under 250 pages is the comeback sweet spot.'],
        ['Make a cosy reading corner', 8, 'building a reading habit', 'Good light, a blanket, phone in another room.'],
        ['Read for 15 minutes', 15, 'focused reading', 'Stop at an exciting moment so you want to come back.'],
        ['Write one line about how it made you feel', 4, 'reflecting on books', 'Feelings count more than plot summaries.'],
      ], 'Mystery & thriller'),
      p('read-notes', 'Read and summarise a non-fiction chapter', 'Paperbacks', 2, 'Remember more of what you read.', [
        ['Skim the headings first', 5, 'previewing a text', 'Know the map before the journey.'],
        ['Read one chapter with a pencil', 20, 'active reading', 'Underline only what surprises you.'],
        ['Summarise it in five bullet points', 10, 'remembering what you read', 'If you can explain it simply, you understood it.'],
      ], 'History & science'),
      p('read-classic', 'Finish a classic with a reading plan', 'E-reader', 3, 'A big book, made friendly with a plan and a reading log.', [
        ['Pick a classic and split it into weekly chunks', 10, 'planning longer reads', 'Divide total pages by the weeks you want to take.'],
        ['Read your first chunk with a character list', 25, 'tracking complex stories', 'Jot each new name with one word about them.'],
        ['Look up the background in 10 minutes', 10, 'reading in context', 'Knowing the era makes everything click.'],
        ['Write a mini review when you finish', 15, 'thinking critically about books', 'What did it say, and what did it make you feel?'],
      ], 'Literary fiction'),
    ],
  },
  {
    key: 'Writing',
    levelQuestion: 'Where are you with writing today?',
    levelDetails: ["I haven't written for fun in ages", 'I jot things down now and then', "I've finished stories, poems or journals", 'I want to write something ambitious'],
    mediumQuestion: 'What have you written before?',
    mediums: ['Journaling', 'Poetry', 'Short stories', 'Blogging', 'Letters', 'Screenwriting'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Writing regularly', 'Finishing pieces', 'Editing my own work', 'Vivid description', 'Writing dialogue', 'Sharing my writing'],
    exploredQuestion: 'What do you love writing about?',
    explored: ['Everyday life', 'Fantasy worlds', 'Nature', 'Memories', 'Relationships', 'Mystery'],
    tryQuestion: 'What would you like to write now?',
    projects: [
      p('write-journal', 'Restart a gentle journaling habit', 'Journaling', 1, 'Three lines a day is plenty.', [
        ["Make a page you'll want to return to", 10, 'building a habit', 'Add a doodle, a ticket stub or a colour.'],
        ['Write three lines about today', 8, 'writing regularly', "No rules. Short is still writing."],
        ['Write one memory from childhood', 12, 'vivid description', 'Use one smell and one sound.'],
      ], 'Memories'),
      p('write-poem', 'Write a small poem about something ordinary', 'Poetry', 2, 'Notice the details, then shape them.', [
        ['List ten tiny details of one object', 8, 'close observation', 'Look for colour, texture, sound and memory.'],
        ['Turn your best details into lines', 12, 'writing imagery', 'Cut every word that does not earn its place.'],
        ['Read it aloud and adjust the rhythm', 10, 'hearing your writing', 'Your ear will catch what your eye misses.'],
        ['Give it a title and a final read', 5, 'finishing pieces', 'Titles can add a whole new layer of meaning.'],
      ], 'Everyday life'),
      p('write-flash', 'Write and edit a 500-word short story', 'Short stories', 3, 'A whole story, start to finish, then polished.', [
        ['Choose a character who wants something', 8, 'creating characters', 'Want + obstacle = story.'],
        ['Draft the story in one sitting', 25, 'drafting freely', 'Do not edit while drafting. Just keep going.'],
        ['Write a scene mostly in dialogue', 15, 'writing dialogue', 'People rarely say exactly what they mean.'],
        ['Cut it down by 10%', 15, 'editing your own work', 'Start with adverbs and repeated ideas.'],
      ], 'Relationships'),
    ],
  },
  {
    key: 'Fitness',
    levelQuestion: 'How does your body feel about exercise right now?',
    levelDetails: ["It's been a long while — gentle please", 'I move a little most weeks', 'I exercise fairly regularly', 'I want a proper challenge'],
    mediumQuestion: 'Which kinds of exercise have you done?',
    mediums: ['Running', 'Yoga', 'Strength training', 'Swimming', 'Cycling', 'Pilates'],
    skillsQuestion: 'Which of these feel comfortable today?',
    skills: ['Jogging 2km without stopping', 'Basic stretches', 'Squats and push-ups', 'Steady breathing while moving', 'Warming up properly', 'Good posture'],
    exploredQuestion: 'Where have you enjoyed moving?',
    explored: ['Outdoors', 'At the gym', 'At home', 'Group classes', 'Races & events', 'Mindful movement'],
    tryQuestion: 'Which would you like to do now?',
    projects: [
      p('fit-yoga-flow', 'A gentle morning yoga flow', 'Yoga', 1, 'Breath-led movement to wake up softly.', [
        ["Learn cat-cow and child's pose", 8, 'gentle mobility', 'Move with your breath, not the clock.'],
        ['Add downward dog and a low lunge', 10, 'building a flow', 'Bend your knees as much as you need.'],
        ['Flow through it all three times', 12, 'linking breath and movement', 'Inhale to open, exhale to fold.'],
      ], 'Mindful movement'),
      p('fit-run-walk', 'Walk-run your way back to 20 minutes', 'Running', 2, 'Gentle intervals that rebuild your running base.', [
        ['Warm up with a brisk 5-minute walk', 5, 'warming up properly', 'Swing your arms — it wakes everything up.'],
        ['Alternate 1 minute jogging, 2 walking', 18, 'building endurance', 'Jog slowly enough to chat.'],
        ['Next time: 2 minutes jogging, 1 walking', 20, 'pacing yourself', 'Slow is smooth, smooth becomes fast.'],
        ['Cool down and stretch your calves', 7, 'recovery', 'Hold each stretch for three slow breaths.'],
      ], 'Outdoors'),
      p('fit-strength', 'A full-body strength circuit', 'Strength training', 3, 'Squats, push-ups, lunges and planks — built into a real workout.', [
        ['Practise squat and push-up form', 10, 'good form', 'Knees follow toes. Push-ups can start on your knees.'],
        ['Add lunges and a plank', 10, 'core stability', 'A straight line from head to heels.'],
        ['Do three rounds of the full circuit', 20, 'building strength', '40 seconds on, 20 seconds rest.'],
        ['Log your reps to beat next week', 5, 'tracking progress', 'One extra rep is a win.'],
      ], 'At home'),
    ],
  },
  {
    key: 'Sports',
    levelQuestion: 'Where are you with sport today?',
    levelDetails: ["I haven't played in years", 'I can kick or hit a ball about', 'I used to play regularly', 'I want to compete again'],
    mediumQuestion: 'Which sports have you played?',
    mediums: ['Football', 'Basketball', 'Tennis', 'Badminton', 'Cricket', 'Table tennis'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Basic ball control', 'Knowing the rules', 'Running for a whole game', 'Playing in a team', 'Serving or shooting accurately'],
    exploredQuestion: 'How have you played?',
    explored: ['School teams', 'With friends', 'Local clubs', 'Leagues', 'Watching more than playing'],
    tryQuestion: 'Which sports would you like to play now?',
    projects: [
      p('sport-touch', 'Get your touch back', 'Football', 1, 'Ball skills against a wall — no team needed.', [
        ['Juggle or tap the ball for 5 minutes', 5, 'ball control', "Count your best streak. It's a game."],
        ['Pass against a wall with both feet', 10, 'passing accuracy', 'Use the inside of your foot and lock your ankle.'],
        ['Dribble a cone course slowly, then faster', 10, 'close control', 'Small touches keep the ball yours.'],
      ], 'With friends'),
      p('sport-racket', 'Rally ten shots in a row', 'Tennis', 2, 'Grip, footwork and a steady rally with a friend or wall.', [
        ['Learn the grip and ready position', 8, 'racket basics', 'Shake hands with the racket.'],
        ['Hit forehands against a wall', 12, 'consistent strokes', 'Turn your shoulders, then swing low to high.'],
        ['Add backhands and footwork', 12, 'moving to the ball', 'Small steps, then set your feet before you hit.'],
        ['Rally with a friend and count', 15, 'keeping a rally alive', 'Aim for the middle — consistency beats power.'],
      ], 'With friends'),
      p('sport-club', 'Play a full game at a local club', 'Basketball', 3, 'From practice to playing with others again.', [
        ['Find a beginner-friendly drop-in session', 10, 'finding a team', "Search 'social' or 'recreational' leagues."],
        ['Practise shooting form for 15 minutes', 15, 'shooting accurately', 'Elbow in, follow through like reaching into a jar.'],
        ['Run sprint-and-recover intervals', 12, 'game fitness', '20 seconds hard, 40 easy.'],
        ['Play one full game', 40, 'playing in a team', 'Say hello to one teammate before you start.'],
      ], 'Local clubs'),
    ],
  },
  {
    key: 'Dance',
    levelQuestion: 'How does dancing feel for you right now?',
    levelDetails: ['Rusty — I just want to move again', 'I can follow along with easy steps', "I've learned and performed routines", 'I want to master harder technique'],
    mediumQuestion: 'Which styles have you danced?',
    mediums: ['Hip hop', 'Contemporary', 'Ballet', 'Salsa', 'Bollywood', 'Freestyle'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Staying on beat', 'Remembering choreography', 'Basic footwork', 'Turns and spins', 'Flexibility', 'Dancing in front of others'],
    exploredQuestion: 'Where have you danced?',
    explored: ['Classes', 'At home', 'Performances', 'Social dancing', 'Online tutorials', 'Music videos'],
    tryQuestion: 'Which styles would you like to dance now?',
    projects: [
      p('dance-groove', 'Find your groove at home', 'Freestyle', 1, 'One song, a bounce, and no one watching.', [
        ['Bounce to the beat of one song', 5, 'feeling the beat', 'Just bend your knees on every beat.'],
        ['Add arms and shoulders', 8, 'full-body movement', 'Copy the song’s energy, not a routine.'],
        ['Freestyle a whole song', 5, 'dancing freely', 'If it feels good, it looks good.'],
      ], 'At home'),
      p('dance-hiphop', 'Learn a short hip hop routine', 'Hip hop', 2, '16 counts of groove you can show off.', [
        ['Learn the bounce and rock', 8, 'hip hop grooves', 'Stay low and relaxed.'],
        ['Learn the first 8 counts', 12, 'learning choreography', 'Count out loud: 5, 6, 7, 8!'],
        ['Learn the next 8 counts', 12, 'remembering choreography', 'Link it to the music, not the numbers.'],
        ['Perform it full-out once', 5, 'performing', 'Big energy, big smile.'],
      ], 'Music videos'),
      p('dance-turns', 'Master a clean pirouette', 'Ballet', 3, 'Spotting, balance and a soft landing.', [
        ['Practise relevé balances', 10, 'balance', 'Pull up through the top of your head.'],
        ['Learn to spot', 10, 'spotting turns', 'Your head turns last and arrives first.'],
        ['Try quarter, half and full turns', 15, 'turning technique', 'Land softly — control beats speed.'],
        ['Film a turn and check your posture', 10, 'self-correction', 'Look for a straight standing leg and level hips.'],
      ], 'Classes'),
    ],
  },
  {
    key: 'Photography',
    levelQuestion: 'Where are you with photography?',
    levelDetails: ['I mostly point and shoot', 'I think about framing a bit', "I've shot and edited sets I'm proud of", 'I want to master light and manual settings'],
    mediumQuestion: 'What have you shot with?',
    mediums: ['Phone camera', 'Mirrorless/DSLR', 'Film camera', 'Editing apps'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Composition basics', 'Rule of thirds', 'Using natural light', 'Manual settings', 'Editing photos', 'Shooting portraits'],
    exploredQuestion: 'What have you loved photographing?',
    explored: ['Nature', 'Street', 'Portraits', 'Food', 'Travel', 'Macro'],
    tryQuestion: 'What would you like to shoot with now?',
    projects: [
      p('photo-golden', 'Photograph the golden hour', 'Phone camera', 1, 'The easiest beautiful light there is.', [
        ['Check when golden hour is today', 3, 'planning around light', "It's the hour after sunrise and before sunset."],
        ['Shoot with the light behind your subject', 10, 'using natural light', 'Look for glowing edges and long shadows.'],
        ['Shoot facing the light', 10, 'working with contrast', 'Tap on the brightest area to tame it.'],
        ['Pick your favourite three shots', 5, 'editing your selection', 'Choose by feeling, not perfection.'],
      ], 'Nature'),
      p('photo-manual', 'Learn the exposure triangle', 'Mirrorless/DSLR', 2, 'Aperture, shutter and ISO — finally clicking.', [
        ['Shoot one scene at three apertures', 10, 'controlling depth of field', 'Low f-number = blurry background.'],
        ['Freeze and blur motion with shutter speed', 12, 'controlling motion', 'Try 1/1000 then 1/15 on moving water.'],
        ['Find the highest clean ISO on your camera', 8, 'managing noise', 'Zoom in on shadows to spot grain.'],
        ['Shoot a full scene in manual mode', 15, 'manual settings', 'Set aperture first, then shutter, then ISO.'],
      ], 'Street'),
      p('photo-story', 'Tell a story in five photographs', 'Phone camera', 3, 'Wide, medium, detail, portrait, ending — a tiny photo essay.', [
        ['Choose a story and plan five shots', 10, 'visual storytelling', 'A market, a recipe, a morning walk — anything with a beginning and end.'],
        ['Shoot the wide establishing photo', 10, 'setting the scene', 'Show where we are.'],
        ['Shoot details and a portrait', 15, 'telling a story with details', 'Hands and textures tell stories too.'],
        ['Edit all five to match', 15, 'consistent editing', 'Use the same warmth and contrast on each.'],
      ], 'Travel'),
    ],
  },
  {
    key: 'Cooking',
    levelQuestion: 'How comfortable are you cooking meals?',
    levelDetails: ['I mostly heat things up', 'I can follow a simple recipe', 'I cook a few dishes from memory', 'I want restaurant-level skills'],
    mediumQuestion: 'What have you cooked before?',
    mediums: ['Everyday meals', 'Curries & stews', 'Pasta & noodles', 'Salads & bowls', 'Grilling', 'Soups'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Knife skills', 'Seasoning to taste', 'Following recipes', 'Cooking without a recipe', 'Timing multiple dishes'],
    exploredQuestion: 'Which cuisines do you love?',
    explored: ['Indian', 'Italian', 'East Asian', 'Mexican', 'Middle Eastern', 'Plant-based'],
    tryQuestion: 'What would you like to cook now?',
    projects: [
      p('cook-knife', 'Knife skills and a fresh salad', 'Salads & bowls', 1, 'Chop safely and quickly, then eat the rewards.', [
        ['Learn the claw grip', 6, 'knife safety', 'Fingertips tucked, knuckles guide the blade.'],
        ['Dice an onion the easy way', 10, 'efficient chopping', 'Leave the root on — it holds everything together.'],
        ['Chop a colourful salad and whisk a dressing', 15, 'knife skills', '3 parts oil, 1 part acid, pinch of salt.'],
      ], 'Plant-based'),
      p('cook-pasta', 'Fresh pasta, by hand', 'Pasta & noodles', 2, 'Flour, eggs and a rolling pin.', [
        ['Mix and knead the dough', 15, 'making dough', 'It should feel like a soft earlobe.'],
        ['Rest it while you make a quick sauce', 20, 'timing multiple dishes', 'Garlic, butter and parmesan are plenty.'],
        ['Roll and cut tagliatelle', 15, 'shaping pasta', 'Flour generously so nothing sticks.'],
        ['Cook for two minutes and toss', 5, 'finishing a dish', 'Save a cup of pasta water for the sauce.'],
      ], 'Italian'),
      p('cook-curry', 'Cook a fragrant curry from scratch', 'Curries & stews', 3, 'Bloom whole spices and build deep, layered flavour.', [
        ['Prep and measure everything first', 10, 'mise en place', 'Little bowls make cooking calm.'],
        ['Bloom whole spices in hot oil', 5, 'blooming spices', 'Wait for the crackle and the smell.'],
        ['Cook the onion-tomato base slowly', 20, 'building flavour', 'Oil separating from the masala means it is ready.'],
        ['Simmer, then season to taste', 15, 'seasoning to taste', 'Taste, adjust salt, then add a squeeze of lemon.'],
      ], 'Indian'),
    ],
  },
  {
    key: 'Baking',
    levelQuestion: 'How comfortable are you with baking?',
    levelDetails: ['I have barely used an oven', 'I can follow a simple recipe', "I've baked cakes or bread I was proud of", 'I want to bake showstoppers'],
    mediumQuestion: 'What have you baked before?',
    mediums: ['Cookies', 'Cakes & cupcakes', 'Bread', 'Pastry', 'Desserts'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Measuring accurately', 'Creaming butter & sugar', 'Kneading dough', 'Knowing when bakes are done', 'Piping & decorating'],
    exploredQuestion: 'What do you love baking?',
    explored: ['Cosy classics', 'Chocolate everything', 'Fruit bakes', 'Celebration cakes', 'Savoury bakes', 'Vegan bakes'],
    tryQuestion: 'What would you like to bake now?',
    projects: [
      p('bake-cookies', 'Bake a batch of perfect cookies', 'Cookies', 1, 'Golden edges, soft middles, happy kitchen.', [
        ['Weigh and prepare your ingredients', 8, 'measuring accurately', 'Scales beat cups every time.'],
        ['Cream butter and sugar until fluffy', 10, 'creaming technique', 'Pale and fluffy means air is trapped.'],
        ['Scoop, chill and bake', 20, 'baking evenly', 'Chilling the dough stops them spreading.'],
        ['Cool and taste-test', 10, 'judging doneness', 'They firm up as they cool — pull them early.'],
      ], 'Chocolate everything'),
      p('bake-bread', 'Bake a simple loaf of bread', 'Bread', 2, 'Knead, rise, bake — and that smell.', [
        ['Mix the dough', 10, 'combining dough', 'Water should feel like a warm bath.'],
        ['Knead until smooth', 12, 'kneading', 'Push, fold, turn. Repeat.'],
        ['Shape after the first rise', 10, 'shaping bread', 'Tuck the edges under for a tight surface.'],
        ['Bake and knock on the bottom', 35, 'knowing when bread is done', 'Hollow sound = done.'],
      ], 'Savoury bakes'),
      p('bake-cake', 'A showstopper layer cake', 'Cakes & cupcakes', 3, 'Level sponges and silky buttercream.', [
        ['Bake two even sponges', 35, 'baking sponges', 'Weigh the batter into each tin.'],
        ['Level and crumb coat', 15, 'cake assembly', 'Chill between coats.'],
        ['Pipe a simple decoration', 15, 'piping & decorating', 'Practise on a plate first.'],
      ], 'Celebration cakes'),
    ],
  },
  {
    key: 'Gardening',
    levelQuestion: 'How green are your fingers right now?',
    levelDetails: ['I have accidentally killed a cactus', 'I keep a plant or two alive', "I've grown things from seed", 'I want a thriving garden'],
    mediumQuestion: 'What have you grown before?',
    mediums: ['Houseplants', 'Herbs', 'Flowers', 'Vegetables', 'Succulents'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Watering the right amount', 'Repotting', 'Growing from seed', 'Pruning', 'Spotting pests', 'Composting'],
    exploredQuestion: 'Where have you gardened?',
    explored: ['Balcony gardening', 'Indoor jungle', 'Allotment', 'Propagation', 'Terrariums', 'Wildflowers'],
    tryQuestion: 'What would you like to grow now?',
    projects: [
      p('garden-herbs', 'Start a windowsill herb garden', 'Herbs', 1, 'Basil and parsley within arm’s reach.', [
        ['Choose your sunniest windowsill', 5, 'reading light', 'Herbs want 6 hours of light.'],
        ['Pot up three herbs', 15, 'potting plants', 'Firm the soil gently around each plant.'],
        ['Water and label them', 5, 'watering the right amount', 'Water when the top inch is dry.'],
      ], 'Balcony gardening'),
      p('garden-cuttings', 'Propagate cuttings in water', 'Houseplants', 2, 'Grow free plants and watch roots appear.', [
        ['Find a healthy stem with a node', 8, 'identifying nodes', 'Roots grow from the little bumps.'],
        ['Snip and place in water', 10, 'taking cuttings', 'Clean scissors, clean jar.'],
        ['Change the water weekly and track roots', 5, 'propagation care', 'Bright light, no direct sun.'],
        ['Pot up once roots are 3cm long', 12, 'transplanting', 'Keep the soil a little moist for the first week.'],
      ], 'Propagation'),
      p('garden-veg', 'Grow salad leaves from seed to plate', 'Vegetables', 3, 'Cut-and-come-again salad all season.', [
        ['Sow seeds in a trough', 15, 'sowing seeds', 'Barely cover them — they need light.'],
        ['Thin seedlings to give them space', 10, 'thinning', 'Eat the thinnings! Micro-greens.'],
        ['Feed and protect from slugs', 10, 'plant care', 'A copper strip deters slugs.'],
        ['Harvest your first bowl', 10, 'harvesting', 'Pick outer leaves; let the centre keep growing.'],
      ], 'Allotment'),
    ],
  },
  {
    key: 'Yarn Crafts',
    levelQuestion: 'Where are you with knitting and crochet?',
    levelDetails: ["I've never held a hook or needles", 'I can do a basic stitch', "I've finished scarves or squares", 'I want to make garments'],
    mediumQuestion: 'What have you tried before?',
    mediums: ['Crochet', 'Knitting', 'Macramé', 'Embroidery'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Making a slip knot', 'Keeping even tension', 'Reading patterns', 'Counting stitches', 'Changing colours', 'Finishing ends neatly'],
    exploredQuestion: 'What have you made or wanted to make?',
    explored: ['Scarves', 'Blankets', 'Toys & amigurumi', 'Home decor', 'Gifts', 'Clothes'],
    tryQuestion: 'Which would you like to try now?',
    projects: [
      p('yarn-coaster', 'Crochet a cosy coaster', 'Crochet', 1, 'Chains, rounds and a neat finish.', [
        ['Make a slip knot and a chain', 8, 'foundation stitches', 'Hold the yarn loosely — tension relaxes with practice.'],
        ['Crochet your first round', 12, 'working in the round', 'Place a stitch marker in the first stitch.'],
        ['Add two more rounds', 15, 'increasing evenly', 'Two stitches in each stitch keeps it flat.'],
        ['Fasten off and weave in ends', 6, 'finishing neatly', 'Weave in three directions so it never pops out.'],
      ], 'Home decor'),
      p('yarn-scarf', 'Knit a simple scarf', 'Knitting', 2, 'Steady rows of cosy garter stitch.', [
        ['Cast on 25 stitches', 12, 'casting on', 'Long-tail cast-on looks neat.'],
        ['Knit ten rows', 20, 'even tension', 'Let the needle do the work.'],
        ['Fix a dropped stitch', 10, 'fixing mistakes', 'A crochet hook rescues dropped stitches.'],
        ['Bind off and block', 15, 'finishing', 'Gentle steam makes it drape beautifully.'],
      ], 'Scarves'),
      p('yarn-amigurumi', 'Crochet a tiny amigurumi friend', 'Crochet', 3, 'A little stuffed creature from a real pattern.', [
        ['Learn the magic ring', 10, 'magic ring technique', 'Pull the tail to close the hole completely.'],
        ['Crochet the head following a pattern', 25, 'reading patterns', 'Tick off each round as you finish it.'],
        ['Make the body and stuff firmly', 25, 'shaping 3D pieces', 'More stuffing than you think.'],
        ['Sew it together and add a face', 15, 'assembly & finishing', 'Pin pieces first, then sew.'],
      ], 'Toys & amigurumi'),
    ],
  },
  {
    key: 'Woodworking',
    levelQuestion: 'How comfortable are you with tools?',
    levelDetails: ['I have never used a saw', 'I can do small fixes', "I've built a few simple things", 'I want to build furniture'],
    mediumQuestion: 'Which tools have you used?',
    mediums: ['Hand tools', 'Power drill', 'Saws', 'Sanding & finishing', 'Wood carving'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Measuring accurately', 'Cutting straight', 'Drilling pilot holes', 'Sanding smooth', 'Applying finish'],
    exploredQuestion: 'What would you love to make?',
    explored: ['Home decor', 'Furniture', 'Gifts', 'Upcycling', 'Toys', 'Outdoor projects'],
    tryQuestion: 'What would you like to try now?',
    projects: [
      p('wood-spoon', 'Sand and oil a wooden spoon or board', 'Sanding & finishing', 1, 'A calm, satisfying first project.', [
        ['Sand with coarse, then fine paper', 15, 'sanding smooth', 'Always sand with the grain.'],
        ['Wipe off dust and apply oil', 10, 'applying finish', 'Food-safe mineral oil makes the grain glow.'],
        ['Buff it after 20 minutes', 5, 'finishing touches', 'A soft cloth and small circles.'],
      ], 'Gifts'),
      p('wood-shelf', 'Build a small wooden shelf', 'Saws', 2, 'Measure, cut, sand, oil — and hang it up.', [
        ['Measure twice, mark once', 10, 'accurate measuring', 'A sharp pencil line is a precise line.'],
        ['Cut the pieces', 15, 'cutting straight', 'Let the saw do the work.'],
        ['Drill, screw and assemble', 15, 'drilling pilot holes', 'Pilot holes stop the wood splitting.'],
        ['Sand and oil it', 15, 'finishing', 'Wipe off excess oil after 15 minutes.'],
      ], 'Home decor'),
      p('wood-stool', 'Make a sturdy step stool', 'Power drill', 3, 'Real joinery, a level top and something you will use every day.', [
        ['Cut legs and top to a cut list', 20, 'working from plans', 'Label every piece with masking tape.'],
        ['Mark and drill joints', 20, 'joinery', 'Clamp pieces before drilling.'],
        ['Glue and screw the frame square', 20, 'assembling square', 'Measure both diagonals — equal means square.'],
        ['Sand, finish and test the wobble', 20, 'finishing furniture', 'Fix wobbles by sanding the long leg.'],
      ], 'Furniture'),
    ],
  },
  {
    key: 'Crafts',
    levelQuestion: 'Where are you with making things by hand?',
    levelDetails: ["I'm not crafty… yet", 'I enjoy simple crafts', "I've made gifts or decor I was proud of", 'I want to master a craft'],
    mediumQuestion: 'Which crafts have you tried?',
    mediums: ['Paper crafts', 'Clay & pottery', 'Sewing', 'Candle making', 'Jewellery'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Cutting neatly', 'Following instructions', 'Choosing colours', 'Working with glue', 'Finishing details'],
    exploredQuestion: 'What do you love making?',
    explored: ['Home decor', 'Gifts', 'Wearables', 'Upcycling', 'Seasonal crafts', 'Stationery'],
    tryQuestion: 'Which crafts would you like to try now?',
    projects: [
      p('craft-cards', 'Make pressed-flower cards', 'Paper crafts', 1, 'Delicate handmade cards for people you love.', [
        ['Press flowers in a heavy book', 10, 'pressing flowers', 'Thin petals press best.'],
        ['Arrange a layout on card', 10, 'composition', 'Odd numbers look more natural.'],
        ['Glue and seal', 10, 'delicate gluing', 'Tweezers help with fragile petals.'],
      ], 'Gifts'),
      p('craft-clay', 'A pinch pot in air-dry clay', 'Clay & pottery', 2, 'Squish, pinch and decorate a tiny pot.', [
        ['Roll a smooth ball', 5, 'preparing clay', 'Warm the clay in your hands.'],
        ['Pinch the walls evenly', 15, 'pinch technique', 'Rotate as you pinch.'],
        ['Smooth, dry and decorate', 15, 'finishing pottery', 'A damp finger smooths cracks.'],
      ], 'Home decor'),
      p('craft-sew', 'Sew a lined drawstring bag', 'Sewing', 3, 'Straight seams, a neat lining and a useful bag.', [
        ['Cut outer and lining fabric', 12, 'cutting fabric', 'Iron first — wrinkles lie.'],
        ['Sew the side seams', 15, 'straight seams', 'Follow the edge of the presser foot.'],
        ['Join lining and turn it right side out', 15, 'construction', 'Leave a gap in the lining to turn it through.'],
        ['Make the channel and thread the cord', 15, 'finishing', 'A safety pin guides the cord through.'],
      ], 'Wearables'),
    ],
  },
  {
    key: 'Gaming',
    levelQuestion: 'Where are you with games?',
    levelDetails: ['I used to play, now I barely do', 'I play casually now and then', 'I finish games I start', 'I want to master something hard'],
    mediumQuestion: 'What have you played?',
    mediums: ['Story games', 'Cozy & sim games', 'Strategy', 'Board games', 'Making games'],
    skillsQuestion: 'Which of these feel true?',
    skills: ['Finishing games', 'Learning new controls', 'Playing with others', 'Strategic thinking', 'Sticking with hard levels'],
    exploredQuestion: 'Which kinds of games have you loved?',
    explored: ['RPGs', 'Puzzle games', 'Building games', 'Co-op', 'Indie games', 'Retro'],
    tryQuestion: 'What would you like to play now?',
    projects: [
      p('game-cozy', 'Design a cosy space in a sim game', 'Cozy & sim games', 1, 'Decorate, arrange and screenshot.', [
        ['Pick a theme', 5, 'creative planning', 'Seasons and colours make great themes.'],
        ['Build and decorate a room', 25, 'design thinking', 'Odd-numbered groupings look natural.'],
        ['Take a beautiful screenshot', 5, 'composition', 'Hide the HUD for a clean shot.'],
      ], 'Building games'),
      p('game-board', 'Host a board game night', 'Board games', 2, 'Learn a new game well enough to teach it.', [
        ['Pick a game and watch a rules video', 15, 'learning new rules', 'Under-an-hour games are perfect for a first night.'],
        ['Play a practice round solo', 20, 'understanding strategy', 'Play every seat to learn the flow.'],
        ['Invite two or three friends', 5, 'playing with others', 'A specific date makes it real.'],
        ['Teach and play', 45, 'teaching a game', 'Explain the goal first, then the turns.'],
      ], 'Co-op'),
      p('game-make', 'Make a tiny game in a free engine', 'Making games', 3, 'A character, a jump and one goal.', [
        ['Install a beginner-friendly engine', 10, 'setting up tools', 'Godot and GDevelop are free and friendly.'],
        ['Make a character move and jump', 25, 'basic game logic', 'Follow one short official tutorial.'],
        ['Add one goal and one obstacle', 25, 'game design', 'A coin to collect and a spike to avoid is a whole game.'],
        ['Let a friend play it', 10, 'playtesting', "Watch silently — don't explain anything."],
      ], 'Indie games'),
    ],
  },
  {
    key: 'Hiking',
    levelQuestion: 'How do you feel about time outdoors?',
    levelDetails: ['I mostly stay in', 'I enjoy walks in the park', "I've done proper hikes", 'I want bigger adventures'],
    mediumQuestion: 'What have you done outdoors?',
    mediums: ['Nature walks', 'Day hikes', 'Camping', 'Birdwatching', 'Trail running'],
    skillsQuestion: 'Which of these feel comfortable?',
    skills: ['Walking 5km', 'Reading a trail map', 'Packing the right gear', 'Checking the weather', 'Walking on uneven ground'],
    exploredQuestion: 'Where do you love being?',
    explored: ['Forests', 'Mountains', 'Coast', 'Local parks', 'Lakes & rivers', 'Night skies'],
    tryQuestion: 'What would you like to do now?',
    projects: [
      p('hike-walk', 'A mindful nature walk', 'Nature walks', 1, 'Slow down and notice the small things.', [
        ['Leave your headphones at home', 2, 'being present', 'Let the outdoors be the soundtrack.'],
        ['Walk slowly for 20 minutes', 20, 'mindful walking', 'Notice five sounds and three smells.'],
        ['Photograph one tiny thing', 5, 'noticing details', 'A leaf, a feather, a puddle.'],
      ], 'Local parks'),
      p('hike-5k', 'Plan and hike a 5km trail', 'Day hikes', 2, 'A proper little adventure, well prepared.', [
        ['Pick a trail and check the weather', 10, 'planning', 'Look at reviews for recent trail conditions.'],
        ['Pack water, snacks and layers', 10, 'packing essentials', 'Cotton is cosy until it gets wet.'],
        ['Hike it at a chatty pace', 75, 'endurance', 'Rest before you are tired.'],
      ], 'Forests'),
      p('hike-compass', 'Navigate a trail with map and compass', 'Day hikes', 3, 'Find your way without relying on phone signal.', [
        ['Learn the parts of a compass', 10, 'compass basics', 'Red is north — "red Fred in the shed".'],
        ['Orient a map to north', 10, 'orienting a map', 'Turn the map, not yourself.'],
        ['Take and follow a bearing', 20, 'taking bearings', 'Pick a landmark on your bearing and walk to it.'],
        ['Navigate a short loop', 45, 'real-world navigation', 'Check your position at every junction.'],
      ], 'Mountains'),
    ],
  },
]

const genericGuide: GuideDef = {
  key: 'generic',
  levelQuestion: 'Where are you with this hobby today?',
  levelDetails: ["It's been a long time", 'I know the basics', "I've finished a few things", 'I want a challenge'],
  mediumQuestion: 'How have you enjoyed it before?',
  mediums: ['Learning the basics', 'Making things', 'Practising skills', 'Doing it with others'],
  skillsQuestion: 'Which of these feel true?',
  skills: ['I know the fundamentals', 'I practised regularly', 'I finished projects', 'I learned from mistakes', 'I taught myself new things'],
  exploredQuestion: 'How have you learned before?',
  explored: ['Tutorials', 'Classes', 'Communities', 'Books', 'Experimenting'],
  tryQuestion: 'What would you like to try now?',
  projects: [
    p('gen-basics', 'Reconnect with the basics', 'Learning the basics', 1, 'A gentle warm-up to remind your hands and head.', [
      ['Gather what you need', 8, 'setting up your space', 'Make it easy to start next time too.'],
      ['Practise one core skill', 15, 'the fundamentals', 'Slow and accurate beats fast and messy.'],
      ['Reflect on what felt good', 5, 'noticing progress', 'Write one sentence.'],
    ]),
    p('gen-tutorial', 'Follow a guided tutorial', 'Practising skills', 2, 'Learn one new technique from someone else.', [
      ['Find a beginner tutorial', 8, 'learning from others', 'Pick one under 20 minutes.'],
      ['Follow along step by step', 20, 'teaching yourself new things', 'Pause often.'],
      ['Repeat it from memory', 15, 'remembering new skills', "What you can repeat, you've learned."],
    ]),
    p('gen-own', 'Create something that is yours', 'Making things', 3, 'Your own idea, start to finish.', [
      ['Plan your own idea', 10, 'designing your own pieces', 'Combine two things you love.'],
      ['Make a first version', 30, 'creative confidence', 'Rough first, refine later.'],
      ['Improve one thing', 15, 'iterating', 'Small improvements add up.'],
      ['Share it with someone', 5, 'sharing your work', 'Pride is allowed.'],
    ]),
  ],
}

const toGuide = (def: GuideDef): HobbyGuide => ({
  ...def,
  projects: def.projects.map((project) => ({
    ...project,
    steps: project.steps.map(([title, minutes, skill, tip]) => ({ title, minutes, skill, tip })),
  })),
})

const guideList = guides.map(toGuide)
const generic = toGuide(genericGuide)

/** Every built-in hobby category, in display order. */
export const HOBBY_CATEGORIES = guideList.map((guide) => guide.key)

/** Older combined category names map onto the new, separate ones. */
const LEGACY_NAMES: Record<string, string> = {
  'Art & Drawing': 'Painting & Drawing',
  'Music & Instruments': 'Music',
  'Sports & Fitness': 'Fitness',
  'Reading & Writing': 'Writing',
  'Cooking & Baking': 'Cooking',
  'Crafting & DIY': 'Crafts',
  'Outdoor Activities': 'Hiking',
}

export const canonicalHobby = (hobby: string) => LEGACY_NAMES[hobby] ?? hobby

export function guideFor(hobby: string): HobbyGuide {
  const name = canonicalHobby(hobby)
  const exact = guideList.find((guide) => guide.key === name)
  if (exact) return exact
  const lower = name.toLowerCase()
  const keyword = guideList.find((guide) =>
    guide.key.toLowerCase().split(/\s*&\s*|\s+/).some((word) => word.length > 3 && lower.includes(word)),
  )
  return keyword ?? { ...generic, key: name }
}

export const difficultyLabel = (level: number) => DIFFICULTIES[Math.min(2, Math.max(0, level - 1))]

/** Starting level (1–4) blends the self-described level with how many basics feel comfortable. */
export function effectiveLevel(assessment?: HobbyAssessment) {
  if (!assessment) return 1
  const bonus = assessment.skills.length >= 4 ? 1 : 0
  return Math.min(4, Math.max(1, assessment.level + bonus))
}

/** The project difficulty that best fits someone's level. */
export const recommendedDifficulty = (assessment?: HobbyAssessment): Difficulty => {
  const level = effectiveLevel(assessment)
  return level <= 2 ? 1 : level === 3 ? 2 : 3
}

const wantsToTry = (assessment?: HobbyAssessment) =>
  (assessment?.tryMediums ?? []).filter((medium) => medium !== SURPRISE)

/** All projects, best fit first: preferred mediums, right difficulty, favourite subjects. */
export function rankProjects(hobby: string, assessment?: HobbyAssessment): Project[] {
  const guide = guideFor(hobby)
  const target = recommendedDifficulty(assessment)
  const tryList = wantsToTry(assessment)
  const explored = assessment?.explored ?? []
  const score = (project: Project) => {
    const medium = tryList.length ? (tryList.includes(project.focus) ? 0 : 1) : 0
    const difficulty = Math.abs(project.level - target) + (project.level < target ? 0.5 : 0)
    const subject = project.subject && explored.includes(project.subject) ? 0 : 0.3
    return difficulty * 2 + medium * 1.5 + subject
  }
  return [...guide.projects].sort((a, b) => score(a) - score(b))
}

export function suggestionReason(project: Project, assessment?: HobbyAssessment) {
  if (!assessment) return 'A gentle place to begin'
  const parts: string[] = []
  if (wantsToTry(assessment).includes(project.focus)) parts.push(`Uses ${project.focus.toLowerCase()}, which you want to try`)
  if (project.subject && assessment.explored.includes(project.subject)) parts.push(`you enjoy ${project.subject.toLowerCase()}`)
  const target = recommendedDifficulty(assessment)
  parts.push(project.level === target ? 'right at your level' : project.level > target ? 'a gentle stretch' : 'a confident warm-up')
  const text = parts.join(' · ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * How many of a project's opening steps someone may skip. Beginners do every
 * step; more experienced people can skip warm-ups on easier projects. The final
 * step is never skippable, so finishing a project always means doing it.
 */
export function skippableSteps(project: Project, assessment?: HobbyAssessment) {
  const level = effectiveLevel(assessment)
  const count = level - project.level - 1 + (level >= 3 ? 1 : 0)
  return Math.max(0, Math.min(project.steps.length - 1, count))
}

export const projectMinutes = (project: Project) => project.steps.reduce((sum, step) => sum + step.minutes, 0)

/** A reassuring line for the start of a timed step. */
export function reassurance(step: Step, index: number) {
  const lines = [
    `In the next ${step.minutes} minutes, you'll get noticeably better at ${step.skill}.`,
    `Give this ${step.minutes} minutes. By the end, ${step.skill} will feel more familiar than it does right now.`,
    `${step.minutes} minutes from now, you'll have practised ${step.skill} — and that is real progress.`,
    `Just ${step.minutes} minutes. You're not behind; you're building ${step.skill}, one calm step at a time.`,
  ]
  return lines[index % lines.length]
}

/* ------------------------------------------------------- project progress */

export const projectKey = (hobby: string, projectId: string) => `${hobby}::${projectId}`

export type ProjectProgress = {
  record?: ProjectRecord
  /** Steps finished or skipped. */
  handled: number
  done: number
  started: boolean
  finished: boolean
  /** Index of the next step to do, or -1 when every step is handled. */
  next: number
  completions: number
}

export function projectProgress(project: Project, record?: ProjectRecord): ProjectProgress {
  const done = record?.done ?? []
  const skipped = record?.skipped ?? []
  const handled = project.steps.filter((_, i) => done.includes(i) || skipped.includes(i)).length
  const next = project.steps.findIndex((_, i) => !done.includes(i) && !skipped.includes(i))
  const completions = record?.completions ?? 0
  return {
    record,
    handled,
    done: done.length,
    started: handled > 0,
    finished: next === -1,
    next,
    completions,
  }
}

type ProgressData = {
  hobbyAssessments: Record<string, HobbyAssessment>
  projectRecords: Record<string, ProjectRecord>
  activeProjects: Record<string, string>
}

export type HobbyState = {
  assessed: boolean
  projects: Project[]
  /** The project someone is currently working on (or the best next one). */
  project: Project
  progress: ProjectProgress
  step: Step
  stepIndex: number
  finishedCount: number
  total: number
  allFinished: boolean
}

/** Where someone is in a hobby: their active project, next step and how many projects are done. */
export function hobbyState(hobby: string, data: ProgressData): HobbyState {
  const assessment = data.hobbyAssessments[hobby]
  const projects = rankProjects(hobby, assessment)
  const progressOf = (project: Project) => projectProgress(project, data.projectRecords[projectKey(hobby, project.id)])
  const finishedCount = projects.filter((project) => progressOf(project).completions > 0).length
  const activeId = data.activeProjects[hobby]
  const active = projects.find((project) => project.id === activeId && progressOf(project).next !== -1)
  const project =
    active ??
    projects.find((item) => progressOf(item).started && progressOf(item).next !== -1) ??
    projects.find((item) => progressOf(item).completions === 0) ??
    projects[0]
  const progress = progressOf(project)
  const stepIndex = progress.next === -1 ? project.steps.length - 1 : progress.next
  return {
    assessed: Boolean(assessment),
    projects,
    project,
    progress,
    step: project.steps[stepIndex],
    stepIndex,
    finishedCount,
    total: projects.length,
    allFinished: finishedCount >= projects.length,
  }
}
