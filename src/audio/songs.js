// Original compositions for OVERDRIVE. All notes written for this game.
// Melody tokens: note:len (len in 16th steps), r:len = rest.
// Bass/stab chars: x root (or chord), o octave, 5 fifth, - hold, . rest.
// Drums: x hit, o open hat.
// voices: which synth preset plays each layer (FM presets give the early-90s arcade colour).

const ROCK = { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', hat16: 'xxxxxxxxxxxxxxxx' };
const DRIVE = { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', hat16: 'xxoxxxoxxxoxxxox' };
const FUNK = { kick: 'x..x..x...x..x..', snare: '....x.......x..x', hat: 'x.xxx.xxx.xxx.xx', hat16: 'xxxxxxxxxxxxxxxx' };

export const SONGS = {
  title: {
    bpm: 120,
    chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'B'],
    voices: { lead: 'brass', bass: 'slap', arp: 'bell', stab: 'brass' },
    bass: 'x..x..o.x..x.5o.',
    stab: 'x-.....x-.......',
    arp: { rate: 2, mode: 'updown', base: 76 },
    drums: ROCK,
    melody:
      'e5:4 g5:4 b5:6 a5:2 g5:4 e5:4 c5:4 e5:4 d5:4 g5:4 b5:4 d6:4 c6:6 b5:2 a5:8 ' +
      'e5:4 g5:4 b5:4 e6:4 d6:4 c6:4 g5:4 e5:4 f#5:4 a5:4 d6:4 c6:4 b5:12 d#6:4',
    sections: [
      { bars: 4, layers: ['pad', 'arp'] },
      { bars: 8, layers: ['pad', 'arp', 'lead', 'kick', 'bass'] },
      { bars: 8, layers: ['arp', 'lead', 'drums', 'bass', 'stab'] },
      { bars: 8, layers: ['pad', 'arp', 'drums', 'bass', 'stab'] },
    ],
    loopFrom: 1,
  },

  select: {
    bpm: 124,
    chords: ['Dm', 'Bb', 'C', 'A'],
    voices: { lead: 'brass', bass: 'slap', arp: 'bell', stab: 'brass' },
    bass: 'x.xo..x.x.xo..5.',
    stab: '....x-......x-..',
    arp: { rate: 2, mode: 'up', base: 74 },
    drums: FUNK,
    melody: 'd5:4 a5:4 f5:2 e5:2 d5:4 f5:4 bb5:4 a5:2 g5:2 f5:4 e5:4 c6:4 g5:2 f5:2 e5:4 c#6:8 a5:8',
    sections: [
      { bars: 4, layers: ['drums', 'bass', 'stab', 'arp'] },
      { bars: 8, layers: ['drums', 'bass', 'stab', 'arp', 'lead'] },
    ],
    loopFrom: 0,
  },

  suburbs: {
    bpm: 128,
    chords: ['A', 'D', 'E', 'A', 'F#m', 'D', 'E', 'E'],
    voices: { lead: 'fmlead', bass: 'slap', arp: 'epiano', stab: 'brass' },
    bass: 'x..xo.x.x..xo.5.',
    stab: '..x-..x-..x-..x-',
    arp: { rate: 2, mode: 'up', base: 69 },
    drums: DRIVE,
    melody:
      'c#6:4 e6:4 a5:4 c#6:2 e6:2 f#6:4 e6:2 d6:2 a5:8 b5:4 g#5:4 e5:4 b5:4 a5:12 e5:4 ' +
      'f#5:4 a5:4 c#6:4 f#6:4 e6:4 d6:4 a5:4 f#5:4 g#5:4 b5:4 e6:4 d6:4 c#6:4 b5:4 g#5:8',
    sections: [
      { bars: 4, layers: ['arp', 'kick', 'bass'] },
      { bars: 8, layers: ['arp', 'drums', 'bass', 'stab'] },
      { bars: 8, layers: ['arp', 'drums', 'bass', 'lead'] },
      { bars: 8, layers: ['pad', 'drums', 'bass', 'lead', 'stab'] },
    ],
    loopFrom: 1,
  },

  neon: {
    bpm: 118,
    chords: ['Cm', 'Cm', 'Ab', 'Bb', 'Cm', 'Cm', 'Fm', 'G'],
    voices: { lead: 'lead', bass: 'bass', arp: 'arp', stab: 'brass' },
    bass: 'x.xo.xx.x.xo.x5o',
    stab: 'x-......x-..x-..',
    arp: { rate: 1, mode: 'up' },
    drums: FUNK,
    melody:
      'c5:2 r:2 c5:2 eb5:2 g5:4 f5:2 eb5:2 g5:6 bb5:2 c6:8 ab5:4 g5:2 f5:2 eb5:4 c5:4 d5:4 f5:4 bb5:4 ab5:4 ' +
      'g5:2 r:2 g5:2 bb5:2 c6:4 bb5:2 g5:2 eb6:6 d6:2 c6:8 ab5:4 c6:4 f6:4 eb6:4 d6:4 b5:4 g5:4 b5:4',
    sections: [
      { bars: 4, layers: ['pad', 'kick', 'arp'] },
      { bars: 8, layers: ['pad', 'arp', 'drums', 'bass'] },
      { bars: 8, layers: ['pad', 'arp', 'drums', 'bass', 'lead'] },
      { bars: 8, layers: ['arp', 'drums', 'bass', 'lead', 'stab'] },
    ],
    loopFrom: 1,
  },

  harbour: {
    bpm: 112,
    chords: ['Dm', 'C', 'Bb', 'C', 'Dm', 'F', 'C', 'A'],
    voices: { lead: 'fmlead', bass: 'slap', arp: 'bell', stab: 'brass' },
    bass: 'x...x.o.x..5x...',
    stab: '........x-......',
    arp: { rate: 2, mode: 'updown', base: 72 },
    drums: ROCK,
    melody:
      'd5:4 f5:4 a5:6 g5:2 e5:4 g5:4 c6:8 bb5:4 a5:4 f5:4 d5:4 e5:8 g5:8 ' +
      'a5:4 d6:4 c6:2 a5:2 f5:4 c6:4 a5:4 f5:4 a5:4 g5:4 e5:4 c5:4 e5:4 c#5:8 e5:4 a5:4',
    sections: [
      { bars: 4, layers: ['pad', 'arp'] },
      { bars: 8, layers: ['pad', 'arp', 'drums', 'bass'] },
      { bars: 8, layers: ['pad', 'arp', 'drums', 'bass', 'lead'] },
      { bars: 8, layers: ['arp', 'drums', 'bass', 'lead', 'stab'] },
    ],
    loopFrom: 1,
  },

  airport: {
    bpm: 132,
    chords: ['Bb', 'F', 'Gm', 'Eb', 'Bb', 'F', 'Eb', 'F'],
    voices: { lead: 'brass', bass: 'slap', arp: 'arp', stab: 'brass' },
    bass: 'x.ox.ox.x.ox.o5o',
    stab: 'x-....x-....x-..',
    arp: { rate: 1, mode: 'updown' },
    drums: DRIVE,
    melody:
      'bb4:4 d5:4 f5:4 bb5:4 a5:6 g5:2 f5:4 c5:4 d5:4 g5:4 bb5:4 d6:4 c6:6 bb5:2 g5:8 ' +
      'f5:4 bb5:4 d6:4 f6:4 eb6:4 d6:4 c6:4 a5:4 bb5:4 g5:4 eb5:4 g5:4 f5:8 a5:4 c6:4',
    sections: [
      { bars: 4, layers: ['arp', 'kick', 'stab'] },
      { bars: 8, layers: ['pad', 'arp', 'drums', 'bass'] },
      { bars: 8, layers: ['arp', 'drums', 'bass', 'lead', 'stab'] },
      { bars: 8, layers: ['pad', 'arp', 'drums', 'bass', 'lead'] },
    ],
    loopFrom: 1,
  },

  storm: {
    bpm: 140,
    chords: ['Em', 'F', 'Em', 'D', 'Em', 'F', 'G', 'F'],
    voices: { lead: 'fmlead', bass: 'bass', arp: 'bell', stab: 'brass' },
    bass: 'xxoxxxoxxxoxxxox',
    stab: 'x-.x-.x-........',
    arp: { rate: 1, mode: 'down', base: 76 },
    drums: FUNK,
    melody:
      'e5:2 e5:2 b5:4 g5:2 f#5:2 e5:4 f5:4 a5:4 c6:6 b5:2 b5:4 g5:4 e5:4 b4:4 d5:4 f#5:4 a5:4 d6:4 ' +
      'e6:4 d6:2 b5:2 g5:4 e5:4 f5:4 c6:4 a5:4 f5:4 g5:4 b5:4 d6:4 g6:4 f6:12 e6:4',
    sections: [
      { bars: 4, layers: ['pad', 'bass'] },
      { bars: 8, layers: ['pad', 'arp', 'drums', 'bass'] },
      { bars: 8, layers: ['arp', 'drums', 'bass', 'lead', 'stab'] },
      { bars: 8, layers: ['pad', 'drums', 'bass', 'lead'] },
    ],
    loopFrom: 1,
  },

  boss: {
    bpm: 146,
    chords: ['Am', 'F', 'Am', 'E', 'Am', 'F', 'G', 'E'],
    voices: { lead: 'brass', bass: 'slap', arp: 'arp', stab: 'brass' },
    bass: 'xx.xxx.xxx.xxx5x',
    stab: 'x..x..x...x-x-..',
    arp: { rate: 1, mode: 'down' },
    drums: { kick: 'x..xx...x..xx...', snare: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', hat16: 'xxxxxxxxxxxxxxxx' },
    melody:
      'a4:2 a4:2 c5:2 a4:2 e5:4 d5:4 c5:4 a4:4 f5:4 e5:4 a5:2 a5:2 g5:2 a5:2 c6:4 b5:4 g#5:8 e5:8 ' +
      'a5:2 a5:2 c6:2 a5:2 e6:4 d6:4 c6:4 a5:4 f6:4 e6:4 d6:4 b5:4 g5:4 d6:4 e6:8 g#5:8',
    sections: [
      { bars: 2, layers: ['drums', 'bass'] },
      { bars: 8, layers: ['pad', 'arp', 'drums', 'bass', 'lead', 'stab'] },
      { bars: 8, layers: ['arp', 'drums', 'bass', 'lead'] },
    ],
    loopFrom: 1,
  },

  range: {
    bpm: 150,
    chords: ['C', 'Am', 'F', 'G'],
    voices: { lead: 'fmlead', bass: 'slap', arp: 'bell', stab: 'brass' },
    bass: 'x.o.x.o.x.o.x.5.',
    stab: '..x...x...x...x-',
    arp: { rate: 2, mode: 'updown', base: 76 },
    drums: DRIVE,
    melody: 'c5:2 e5:2 g5:2 c6:2 e6:4 c6:4 a5:2 c6:2 e6:2 a6:2 g6:4 e6:4 f6:2 e6:2 d6:2 c6:2 a5:4 f5:4 g5:2 a5:2 b5:2 d6:2 g6:8',
    sections: [
      { bars: 2, layers: ['drums', 'bass'] },
      { bars: 8, layers: ['arp', 'drums', 'bass', 'lead', 'stab'] },
    ],
    loopFrom: 1,
  },
};
