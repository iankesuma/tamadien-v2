/* Tamadien — hewan peliharaan v2: 107 hewan (7 grup), 3 tipe tumbuh kembang:
   - mamalia      : Bayi → Remaja → Dewasa (tanpa telur)
   - ovipar       : Telur → Bayi → Remaja → Dewasa
   - metamorfosis : Telur → Ulat → Dewasa (serangga)
   Ambang XP dihitung dari total poin seluruh kegiatan bawaan (D):
   telur→bayi 0.9D (sehari penuh), remaja 2.5D (hari ke-3), dewasa 6.5D (hari ke-7). */
(function () {
  'use strict';

  var D = 430;
  try {
    if (window.TD_TASKS && window.TD_TASKS.SEED) {
      D = window.TD_TASKS.SEED.reduce(function (s, t) { return s + (t.points || 0); }, 0) || 430;
    }
  } catch (e) {}
  var T_BAYI = Math.round(D * 0.9);
  var T_REMAJA = Math.round(D * 2.5);
  var T_DEWASA = Math.round(D * 6.5);

  var GROUPS = [
    { id: 'mamalia', name: 'Mamalia', icon: '🐾' },
    { id: 'unggas', name: 'Unggas', icon: '🐦' },
    { id: 'ikan', name: 'Ikan & Laut', icon: '🐟' },
    { id: 'reptil', name: 'Reptil & Amfibi', icon: '🦎' },
    { id: 'serangga', name: 'Serangga', icon: '🦋' },
    { id: 'hero', name: 'Pahlawan', icon: '🦸' },
    { id: 'tokoh', name: 'Putri & Peri', icon: '👑' }
  ];

  function A(id, name, group, kind, arch, c) {
    return {
      id: id, name: name, group: group, kind: kind, archetype: arch,
      main: c[0], light: c[1], dark: c[2], belly: c[3], cheek: c[4],
      accent: c[5] || '#F2A93B',
      ears: c[6] || 'none', tail: c[7] || 'none', pattern: c[8] || 'none',
      extras: c[9] || []
    };
  }

  var ANIMALS = [
    /* ---------- MAMALIA (3 fase) ---------- */
    A('kucing', 'Kucing', 'mamalia', 'land', 'mamalia', ['#F2B05E', '#FFE9C9', '#B97A2E', '#FFF6E8', '#F6A6A6', '#E58F8F', 'cat', 'curl', 'stripes']),
    A('kelinci', 'Kelinci', 'mamalia', 'land', 'mamalia', ['#F6EDE6', '#FFFFFF', '#D9BCAA', '#FFFFFF', '#F3A8B4', '#F3A8B4', 'rabbit', 'puff']),
    A('beruang', 'Beruang', 'mamalia', 'land', 'mamalia', ['#B98762', '#EBCDB0', '#7A5436', '#F5E3D1', '#E79191', '#7A5436', 'round', 'puff']),
    A('rusa', 'Rusa', 'mamalia', 'land', 'mamalia', ['#D9A066', '#FFF1DE', '#8A5E33', '#FFF7EC', '#F2A7A0', '#8A5E33', 'catSmall', 'long', 'spots', ['antler']]),
    A('singa', 'Singa', 'mamalia', 'land', 'mamalia', ['#E8A94E', '#FFE3B0', '#A86E1F', '#FFF3DC', '#F2A7A0', '#8A5E22', 'round', 'long', 'none', ['mane']]),
    A('harimau', 'Harimau', 'mamalia', 'land', 'mamalia', ['#F08C3A', '#FFD3A8', '#A8571C', '#FFF1DF', '#F6A6A6', '#7A3F14', 'cat', 'long', 'stripes']),
    A('gajah', 'Gajah', 'mamalia', 'land', 'mamalia', ['#9AA7B5', '#D6DDE6', '#5F6B78', '#E8EDF3', '#E7A3A3', '#5F6B78', 'floppy', 'thin', 'none', ['trunk', 'tusks']]),
    A('kuda', 'Kuda', 'mamalia', 'land', 'mamalia', ['#B07B4F', '#E3BC93', '#6E4628', '#F5E4CF', '#E7A3A3', '#4E3220', 'nubs', 'long', 'none', ['mane']]),
    A('sapi', 'Sapi', 'mamalia', 'land', 'mamalia', ['#F3EFE6', '#FFFFFF', '#B9AFA0', '#FFFFFF', '#F2A7A0', '#8A8274', 'floppy', 'thin', 'patches', ['horns']]),
    A('kambing', 'Kambing', 'mamalia', 'land', 'mamalia', ['#ECE6D8', '#FFFFFF', '#A99F8C', '#FFFFFF', '#F2A7A0', '#8A8274', 'floppy', 'puff', 'none', ['horns', 'goatee']]),
    A('jerapah', 'Jerapah', 'mamalia', 'land', 'mamalia', ['#F2C14E', '#FFE39A', '#B07C1F', '#FFF4D8', '#F2A7A0', '#8A6A1E', 'nubs', 'long', 'patches', ['ossicones']]),
    A('panda', 'Panda', 'mamalia', 'land', 'mamalia', ['#FFFFFF', '#F4F4F0', '#2E3238', '#FFFFFF', '#F3B1B1', '#2E3238', 'round', 'puff', 'none', ['eyepatch']]),
    A('koala', 'Koala', 'mamalia', 'land', 'mamalia', ['#A9B7C1', '#E3E9EE', '#6B7883', '#F2F5F7', '#E7A3A3', '#4E5862', 'roundBig', 'none', 'none']),
    A('monyet', 'Monyet', 'mamalia', 'land', 'mamalia', ['#C08A5A', '#F0D3B4', '#7A4F2B', '#FFF0DE', '#F2A7A0', '#7A4F2B', 'round', 'curl', 'none']),
    A('serigala', 'Serigala', 'mamalia', 'land', 'mamalia', ['#8E9AA6', '#D3DAE1', '#535E69', '#EDF1F4', '#E7A3A3', '#3E4750', 'cat', 'fluff', 'none']),
    A('rubah', 'Rubah', 'mamalia', 'land', 'mamalia', ['#E8743B', '#FFD4B8', '#9B3F17', '#FFF3E8', '#F6A6A6', '#5E2A10', 'catBig', 'fluff', 'none']),
    A('tupai', 'Tupai', 'mamalia', 'land', 'mamalia', ['#C97B45', '#F2C7A4', '#7E4420', '#FFF0E0', '#F2A7A0', '#7E4420', 'catSmall', 'fluffBig', 'none']),
    A('domba', 'Domba', 'mamalia', 'land', 'mamalia', ['#F5F0E6', '#FFFFFF', '#C9BFAE', '#FFFFFF', '#F3B1B1', '#8A8274', 'floppy', 'puff', 'none', ['wool']]),
    A('kelelawar', 'Kelelawar', 'mamalia', 'land', 'mamalia', ['#6B5E80', '#A99BC4', '#3D3350', '#C9BEE0', '#C9A7D6', '#3D3350', 'catSmall', 'none', 'none', ['batwings']]),
    A('musang', 'Musang', 'mamalia', 'land', 'mamalia', ['#A87A4B', '#E6C6A3', '#6B4626', '#F6E6D4', '#F2A7A0', '#4E3220', 'round', 'long', 'stripes']),
    A('tapir', 'Tapir', 'mamalia', 'land', 'mamalia', ['#6F6A69', '#E7E4E2', '#3F3B3A', '#F5F3F2', '#E7A3A3', '#3F3B3A', 'round', 'puff', 'none']),

    /* ---------- UNGGAS (ovipar, 4 fase) ---------- */
    A('burung', 'Burung Kecil', 'unggas', 'bird', 'ovipar', ['#5BB8E8', '#D6F0FF', '#2A7FB5', '#F3FBFF', '#F6A6A6', '#F2A93B', 'none', 'feather', 'none', ['crest']]),
    A('ayam', 'Ayam', 'unggas', 'bird', 'ovipar', ['#E8C45C', '#FFF0C2', '#B08A2A', '#FFF8E2', '#F6A6A6', '#F2A93B', 'none', 'feather', 'none', ['comb']]),
    A('bebek', 'Bebek', 'unggas', 'bird', 'ovipar', ['#F5D04A', '#FFF0B8', '#B8922A', '#FFF8DE', '#F6A6A6', '#F08A2E', 'none', 'feather', 'none']),
    A('angsa', 'Angsa', 'unggas', 'bird', 'ovipar', ['#FBFAF5', '#FFFFFF', '#CFC9BC', '#FFFFFF', '#F6B0B0', '#F08A2E', 'none', 'feather', 'none']),
    A('merpati', 'Merpati', 'unggas', 'bird', 'ovipar', ['#8FA3B5', '#D9E4EC', '#5B6C7C', '#EDF3F8', '#E7A3A3', '#5B6C7C', 'none', 'feather', 'none']),
    A('elang', 'Elang', 'unggas', 'bird', 'ovipar', ['#8A6A45', '#D9B88C', '#5A4126', '#EBD7BC', '#E7A3A3', '#F2B93B', 'none', 'feather', 'none', ['crest']]),
    A('burung_hantu', 'Burung Hantu', 'unggas', 'bird', 'ovipar', ['#B58B5B', '#EBD3B0', '#77552F', '#F6E7D2', '#E7A3A3', '#77552F', 'tufts', 'none', 'none', ['bigeyes']]),
    A('merak', 'Merak', 'unggas', 'bird', 'ovipar', ['#2F8FD0', '#8FD3F5', '#1B5F91', '#DDF3FF', '#F6A6A6', '#F2A93B', 'none', 'peacock', 'none', ['crest']]),
    A('kakak_tua', 'Kakatua', 'unggas', 'bird', 'ovipar', ['#3FC06B', '#A9EBC0', '#1F7A44', '#E4FBEC', '#F6A6A6', '#4E4E52', 'none', 'feather', 'none']),
    A('penguin', 'Penguin', 'unggas', 'bird', 'ovipar', ['#2B3440', '#4E5D6E', '#161C24', '#FAFAFA', '#F2B1B1', '#F2A93B', 'none', 'none', 'none']),
    A('gagak', 'Gagak', 'unggas', 'bird', 'ovipar', ['#2E3238', '#565D66', '#15181C', '#3E444C', '#8A6A6A', '#15181C', 'none', 'feather', 'none']),
    A('kenari', 'Kenari', 'unggas', 'bird', 'ovipar', ['#F5C63C', '#FFE999', '#BE8E16', '#FFF6D4', '#F6A6A6', '#F08A8A', 'none', 'feather', 'none']),
    A('pelikan', 'Pelikan', 'unggas', 'bird', 'ovipar', ['#F0EDE4', '#FFFFFF', '#BFB9A8', '#FFFFFF', '#F6B0B0', '#F2A93B', 'none', 'feather', 'none', ['pouch']]),

    /* ---------- IKAN & LAUT ---------- */
    A('ikan', 'Ikan Kecil', 'ikan', 'fish', 'ovipar', ['#5ED3B2', '#D9FBF0', '#248F74', '#EFFFFA', '#F6A6A6', '#248F74', 'none', 'fin', 'none']),
    A('hiu', 'Hiu', 'ikan', 'fish', 'ovipar', ['#7E97AB', '#CDDCE8', '#4A5F71', '#EAF2F8', '#E7A3A3', '#4A5F71', 'none', 'shark', 'none', ['sharkfin']]),
    A('lumba_lumba', 'Lumba-lumba', 'ikan', 'fish', 'mamalia', ['#7FB2D9', '#D3ECFF', '#3F75A3', '#EFF8FF', '#F2A7A0', '#3F75A3', 'none', 'dolphin', 'none']),
    A('paus', 'Paus', 'ikan', 'fish', 'mamalia', ['#4F7FA8', '#A9CEEA', '#2C567A', '#E6F3FC', '#E7A3A3', '#2C567A', 'none', 'whale', 'none', ['blowhole']]),
    A('gurita', 'Gurita', 'ikan', 'fish', 'ovipar', ['#C86A9A', '#F3C2DA', '#8A3A66', '#FBE6F0', '#F6A6C1', '#8A3A66', 'none', 'tentacle', 'none']),
    A('kepiting', 'Kepiting', 'ikan', 'crab', 'ovipar', ['#E4574C', '#FFB3AC', '#9E2F27', '#FFE0DC', '#F6B0AC', '#9E2F27', 'none', 'none', 'none', ['claws']]),
    A('kura_kura', 'Kura-kura', 'ikan', 'land', 'ovipar', ['#7DA35E', '#C9E3AE', '#4E6E36', '#F0F8E4', '#E7B0A3', '#4E6E36', 'none', 'stub', 'none', ['shell']]),
    A('penyu', 'Penyu', 'ikan', 'fish', 'ovipar', ['#4F9C8A', '#B4E0D4', '#2C6355', '#E8F8F4', '#E7B0A3', '#2C6355', 'none', 'fin', 'none', ['shell']]),
    A('anjing_laut', 'Anjing Laut', 'ikan', 'fish', 'mamalia', ['#8B6B4E', '#E9CDB0', '#553F2C', '#F7ECDF', '#E7A3A3', '#553F2C', 'none', 'flipper', 'none']),

    /* ---------- REPTIL & AMFIBI ---------- */
    A('kadal', 'Kadal', 'reptil', 'land', 'ovipar', ['#6FB04C', '#C6E6AD', '#3F7228', '#EFF8E2', '#E7B0A3', '#3F7228', 'none', 'long', 'none']),
    A('tokek', 'Tokek', 'reptil', 'land', 'ovipar', ['#9DBF6E', '#DAEBBE', '#5E7F3A', '#F4FAE8', '#E7B0A3', '#5E7F3A', 'none', 'long', 'spots']),
    A('buaya', 'Buaya', 'reptil', 'land', 'ovipar', ['#5E8C4A', '#B4D49E', '#33552A', '#EDF7E4', '#D9A38F', '#33552A', 'none', 'long', 'scales', ['snout']]),
    A('katak', 'Katak', 'reptil', 'frog', 'ovipar', ['#63B85B', '#C4EBB7', '#35752F', '#EFFAEA', '#F6A6A6', '#35752F', 'none', 'none', 'spots']),
    A('salamander', 'Salamander', 'reptil', 'land', 'ovipar', ['#E08A4E', '#FFD6AE', '#9B521F', '#FFF0DF', '#F2A7A0', '#9B521F', 'none', 'long', 'stripes']),
    A('ular', 'Ular', 'reptil', 'snake', 'ovipar', ['#8DC45F', '#D2EDB4', '#4F7A2A', '#F2FAE6', '#E7B0A3', '#C8413A', 'none', 'none', 'stripes']),

    /* ---------- SERANGGA (metamorfosis: telur → ulat → dewasa) ---------- */
    A('kupu_kupu', 'Kupu-kupu', 'serangga', 'bug', 'metamorfosis', ['#E27BC2', '#FFD1F0', '#9A3C80', '#FFF0FA', '#F6A6C1', '#9A3C80', 'none', 'none', 'none', ['butterfly']]),
    A('lebah', 'Lebah', 'serangga', 'bug', 'metamorfosis', ['#F5C63C', '#FFE899', '#A37811', '#FFF6D4', '#F6A6A6', '#2E3238', 'none', 'none', 'beestripes', ['beewings']]),
    A('semut', 'Semut', 'serangga', 'bug', 'metamorfosis', ['#8A4B2E', '#C98A64', '#522A17', '#D9A98A', '#D9A38F', '#522A17', 'antenna', 'none', 'none', ['ant']]),
    A('kepik', 'Kepik', 'serangga', 'bug', 'metamorfosis', ['#E4574C', '#FFB3AC', '#8E241D', '#FFE0DC', '#F6B0AC', '#2E3238', 'antenna', 'none', 'dots', ['beetle']]),
    A('capung', 'Capung', 'serangga', 'bug', 'metamorfosis', ['#4FC3C7', '#B9F1F3', '#22797C', '#E9FBFC', '#F6B0C1', '#22797C', 'antenna', 'none', 'none', ['dragonfly']]),
    A('kumbang', 'Kumbang', 'serangga', 'bug', 'metamorfosis', ['#3E5C9A', '#93B2E8', '#1F315F', '#DCE7FB', '#A9B7D9', '#1F315F', 'antenna', 'none', 'none', ['beetle']]),
    A('belalang', 'Belalang', 'serangga', 'bug', 'metamorfosis', ['#7CB342', '#C9E8A0', '#456F20', '#EFFAE0', '#E7B0A3', '#456F20', 'antenna', 'none', 'none', ['hopper']]),
    A('jangkrik', 'Jangkrik', 'serangga', 'bug', 'metamorfosis', ['#8A6A3C', '#D6B98A', '#4E3A1E', '#EFE0C6', '#E7B0A3', '#4E3A1E', 'longantenna', 'none', 'none', ['hopper']]),

    /* ---------- PAHLAWAN (25) — hero yang disukai anak laki-laki ---------- */
    A('kucing_super', 'Kucing Superhero', 'hero', 'land', 'mamalia', ['#F2B05E', '#FFE9C9', '#B97A2E', '#FFF6E8', '#F6A6A6', '#E4574C', 'cat', 'curl', 'none', ['cape', 'mask']]),
    A('anjing_ksatria', 'Anjing Ksatria', 'hero', 'land', 'mamalia', ['#9AA7B5', '#E3EAF0', '#5F6B78', '#F4F8FB', '#E7A3A3', '#3B6FD4', 'floppy', 'puff', 'none', ['cape']]),
    A('kelinci_ninja', 'Kelinci Ninja', 'hero', 'land', 'mamalia', ['#3E4A59', '#8FA0B3', '#1F2733', '#CBD6E2', '#F2A7B0', '#2E3238', 'rabbit', 'puff', 'none', ['mask']]),
    A('beruang_kapten', 'Beruang Kapten', 'hero', 'land', 'mamalia', ['#B98762', '#EBCDB0', '#7A5436', '#F5E3D1', '#E79191', '#2E5DA8', 'round', 'puff', 'none', ['cape']]),
    A('singa_panglima', 'Singa Panglima', 'hero', 'land', 'mamalia', ['#E8A94E', '#FFE3B0', '#A86E1F', '#FFF3DC', '#F2A7A0', '#C8413A', 'round', 'long', 'none', ['mane', 'cape']]),
    A('harimau_petarung', 'Harimau Petarung', 'hero', 'land', 'mamalia', ['#F08C3A', '#FFD3A8', '#A8571C', '#FFF1DF', '#F6A6A6', '#2E3238', 'cat', 'long', 'stripes', ['mask']]),
    A('serigala_ninja', 'Serigala Ninja', 'hero', 'land', 'mamalia', ['#8E9AA6', '#D3DAE1', '#535E69', '#EDF1F4', '#E7A3A3', '#2E3238', 'cat', 'fluff', 'none', ['mask']]),
    A('rubah_detektif', 'Rubah Detektif', 'hero', 'land', 'mamalia', ['#E8743B', '#FFD4B8', '#9B3F17', '#FFF3E8', '#F6A6A6', '#5E2A10', 'catBig', 'fluff', 'none', ['mask']]),
    A('tikus_robot', 'Tikus Robot', 'hero', 'land', 'mamalia', ['#B9C4D0', '#EAF0F6', '#6C7885', '#F2F6FA', '#F2A7B0', '#3B82C4', 'round', 'thin', 'none', ['robot']]),
    A('gajah_panglima', 'Gajah Panglima', 'hero', 'land', 'mamalia', ['#9AA7B5', '#D6DDE6', '#5F6B78', '#E8EDF3', '#E7A3A3', '#C8413A', 'floppy', 'thin', 'none', ['trunk', 'tusks', 'cape']]),
    A('kuda_ksatria', 'Kuda Ksatria', 'hero', 'land', 'mamalia', ['#B07B4F', '#E3BC93', '#6E4628', '#F5E4CF', '#E7A3A3', '#E4574C', 'nubs', 'long', 'none', ['mane', 'cape']]),
    A('elang_super', 'Elang Superhero', 'hero', 'bird', 'ovipar', ['#8A6A45', '#D9B88C', '#5A4126', '#EBD7BC', '#E7A3A3', '#E4574C', 'none', 'feather', 'none', ['crest', 'cape', 'mask']]),
    A('kakatua_bajak', 'Kakatua Bajak Laut', 'hero', 'bird', 'ovipar', ['#3FC06B', '#A9EBC0', '#1F7A44', '#E4FBEC', '#F6A6A6', '#F2B93B', 'none', 'feather', 'none', ['eyepatch', 'crest']]),
    A('boh_detektif', 'Burung Hantu Detektif', 'hero', 'bird', 'ovipar', ['#B58B5B', '#EBD3B0', '#77552F', '#F6E7D2', '#E7A3A3', '#3B82C4', 'tufts', 'none', 'none', ['bigeyes', 'cape']]),
    A('penguin_agen', 'Penguin Agen', 'hero', 'bird', 'ovipar', ['#2B3440', '#4E5D6E', '#161C24', '#FAFAFA', '#F2B1B1', '#E4574C', 'none', 'none', 'none', ['mask', 'cape']]),
    A('hiu_penjaga', 'Hiu Penjaga', 'hero', 'fish', 'ovipar', ['#7E97AB', '#CDDCE8', '#4A5F71', '#EAF2F8', '#E7A3A3', '#E4574C', 'none', 'shark', 'none', ['sharkfin']]),
    A('lumba_pahlawan', 'Lumba-lumba Pahlawan', 'hero', 'fish', 'mamalia', ['#7FB2D9', '#D3ECFF', '#3F75A3', '#EFF8FF', '#F2A7A0', '#E4574C', 'none', 'dolphin', 'none']),
    A('paus_raksasa', 'Paus Raksasa', 'hero', 'fish', 'mamalia', ['#4F7FA8', '#A9CEEA', '#2C567A', '#E6F3FC', '#E7A3A3', '#2C567A', 'none', 'whale', 'none', ['blowhole']]),
    A('kura_ninja', 'Kura-kura Ninja', 'hero', 'land', 'ovipar', ['#5E8C4A', '#C9E3AE', '#33552A', '#F0F8E4', '#E7B0A3', '#2E3238', 'none', 'stub', 'none', ['shell', 'mask']]),
    A('buaya_panglima', 'Buaya Panglima', 'hero', 'land', 'ovipar', ['#5E8C4A', '#B4D49E', '#33552A', '#EDF7E4', '#D9A38F', '#C8413A', 'none', 'long', 'scales', ['snout', 'cape']]),
    A('katak_petarung', 'Katak Petarung', 'hero', 'frog', 'ovipar', ['#63B85B', '#C4EBB7', '#35752F', '#EFFAEA', '#F6A6A6', '#2E3238', 'none', 'none', 'spots', ['mask']]),
    A('ular_panglima', 'Ular Panglima', 'hero', 'snake', 'ovipar', ['#8DC45F', '#D2EDB4', '#4F7A2A', '#F2FAE6', '#E7B0A3', '#C8413A', 'none', 'none', 'stripes']),
    A('kumbang_robot', 'Kumbang Robot', 'hero', 'bug', 'metamorfosis', ['#3E5C9A', '#93B2E8', '#1F315F', '#DCE7FB', '#A9B7D9', '#F2B93B', 'antenna', 'none', 'none', ['beetle']]),
    A('lebah_pasukan', 'Lebah Pasukan', 'hero', 'bug', 'metamorfosis', ['#F5C63C', '#FFE899', '#A37811', '#FFF6D4', '#F6A6A6', '#2E3238', 'none', 'none', 'beestripes', ['beewings']]),
    A('jerapah_penjaga', 'Jerapah Penjaga', 'hero', 'land', 'mamalia', ['#F2C14E', '#FFE39A', '#B07C1F', '#FFF4D8', '#F2A7A0', '#3B6FD4', 'nubs', 'long', 'patches', ['ossicones', 'cape']]),

    /* ---------- PUTRI & PERI (25) — tokoh yang disukai anak perempuan ---------- */
    A('kelinci_putri', 'Kelinci Putri', 'tokoh', 'land', 'mamalia', ['#F9C6D8', '#FFF0F6', '#D98CA8', '#FFFFFF', '#F78FB3', '#F2B93B', 'rabbit', 'puff', 'none', ['tiara', 'gem']]),
    A('kucing_peri', 'Kucing Peri', 'tokoh', 'land', 'mamalia', ['#C9A7E8', '#EBDDFB', '#8E66B8', '#F8F1FF', '#F79BC0', '#F2B93B', 'cat', 'curl', 'none', ['bow', 'gem']]),
    A('kucing_balerina', 'Kucing Balerina', 'tokoh', 'land', 'mamalia', ['#FFFFFF', '#FFF6FA', '#D9C7D3', '#FFF8FC', '#F78FB3', '#F58AB4', 'catSmall', 'curl', 'none', ['bow']]),
    A('kuda_unicorn', 'Kuda Unicorn', 'tokoh', 'land', 'mamalia', ['#FFFFFF', '#F3ECFF', '#B9A7D9', '#FFF8FF', '#F79BC0', '#F58AB4', 'nubs', 'long', 'none', ['mane', 'unicorn', 'gem']]),
    A('rusa_putri', 'Rusa Putri', 'tokoh', 'land', 'mamalia', ['#D9A066', '#FFF1DE', '#8A5E33', '#FFF7EC', '#F2A7A0', '#F2B93B', 'catSmall', 'long', 'spots', ['antler', 'flower']]),
    A('beruang_putri', 'Beruang Putri', 'tokoh', 'land', 'mamalia', ['#E8A7C0', '#FFDCEA', '#B36A85', '#FFF0F6', '#F78FB3', '#F2B93B', 'round', 'puff', 'none', ['tiara']]),
    A('panda_penari', 'Panda Penari', 'tokoh', 'land', 'mamalia', ['#FFFFFF', '#F4F4F0', '#2E3238', '#FFFFFF', '#F3B1B1', '#F58AB4', 'round', 'puff', 'none', ['eyepatch', 'bow']]),
    A('rubah_bintang', 'Rubah Bintang', 'tokoh', 'land', 'mamalia', ['#F0A9C8', '#FFDCEB', '#B65F85', '#FFF4FA', '#F79BC0', '#8E66B8', 'catBig', 'fluff', 'none', ['gem', 'flower']]),
    A('tupai_peri', 'Tupai Peri', 'tokoh', 'land', 'mamalia', ['#D9A7E8', '#F4E1FB', '#8E5FB5', '#FBF2FF', '#F79BC0', '#F2B93B', 'catSmall', 'fluffBig', 'none', ['bow']]),
    A('domba_putri', 'Domba Putri', 'tokoh', 'land', 'mamalia', ['#F5F0E6', '#FFFFFF', '#C9BFAE', '#FFFFFF', '#F3B1B1', '#F58AB4', 'floppy', 'puff', 'none', ['wool', 'tiara']]),
    A('monyet_pelangi', 'Monyet Pelangi', 'tokoh', 'land', 'mamalia', ['#E8B98A', '#FFE4CC', '#A9703E', '#FFF3E6', '#F79BC0', '#7BC9E8', 'round', 'curl', 'none', ['bow']]),
    A('lumba_duyung', 'Lumba-lumba Duyung', 'tokoh', 'fish', 'mamalia', ['#8FD3E8', '#D8F4FD', '#3F8FB0', '#EFFBFF', '#F79BC0', '#F2B93B', 'none', 'dolphin', 'none']),
    A('gurita_peri', 'Gurita Peri', 'tokoh', 'fish', 'ovipar', ['#D98AC2', '#FFD0EC', '#9A3C80', '#FDE8F6', '#F79BC0', '#F2B93B', 'none', 'tentacle', 'none']),
    A('kepiting_putri', 'Kepiting Putri', 'tokoh', 'crab', 'ovipar', ['#F27C95', '#FFC2CF', '#A83C55', '#FFE6EB', '#FFA3B3', '#F2B93B', 'none', 'none', 'none', ['claws']]),
    A('kura_putri', 'Kura-kura Putri', 'tokoh', 'land', 'ovipar', ['#8FBF7A', '#D3EDBF', '#4E7A3A', '#F4FBEA', '#F7A9B8', '#F58AB4', 'none', 'stub', 'none', ['shell', 'flower']]),
    A('penyu_putri', 'Penyu Putri', 'tokoh', 'fish', 'ovipar', ['#5FBFA8', '#C2F0E3', '#2C7A68', '#ECFCF8', '#F7A9B8', '#F58AB4', 'none', 'fin', 'none', ['shell']]),
    A('angsa_balerina', 'Angsa Balerina', 'tokoh', 'bird', 'ovipar', ['#FBFAF5', '#FFFFFF', '#CFC9BC', '#FFFFFF', '#F7A9B8', '#F08A9E', 'none', 'feather', 'none', ['bow', 'gem']]),
    A('kenari_penyanyi', 'Kenari Penyanyi', 'tokoh', 'bird', 'ovipar', ['#F7D46A', '#FFF0A8', '#C09A2A', '#FFFADF', '#F7A9B8', '#F58AB4', 'none', 'feather', 'none', ['bow']]),
    A('merak_putri', 'Merak Putri', 'tokoh', 'bird', 'ovipar', ['#3FA9E0', '#9FDCF8', '#1B5F91', '#E0F4FF', '#F7A9B8', '#F2B93B', 'none', 'peacock', 'none', ['crest', 'tiara']]),
    A('kakatua_putri', 'Kakatua Putri', 'tokoh', 'bird', 'ovipar', ['#F78FB3', '#FFD3E2', '#B34E75', '#FFF0F6', '#F79BC0', '#F2B93B', 'none', 'feather', 'none', ['tiara']]),
    A('kupu_peri', 'Kupu-kupu Peri', 'tokoh', 'bug', 'metamorfosis', ['#F58AB4', '#FFD6E8', '#B34E75', '#FFF0F8', '#F7A9B8', '#8E66B8', 'none', 'none', 'none', ['butterfly']]),
    A('lebah_peri', 'Lebah Peri', 'tokoh', 'bug', 'metamorfosis', ['#F7D46A', '#FFEFA8', '#B38A16', '#FFF8DC', '#F79BC0', '#F58AB4', 'none', 'none', 'beestripes', ['beewings']]),
    A('capung_peri', 'Capung Peri', 'tokoh', 'bug', 'metamorfosis', ['#7BC9E8', '#D3F1FB', '#3B8FB0', '#EFFBFF', '#F79BC0', '#8E66B8', 'antenna', 'none', 'none', ['dragonfly']]),
    A('kepik_bintang', 'Kepik Bintang', 'tokoh', 'bug', 'metamorfosis', ['#E4574C', '#FFB3AC', '#8E241D', '#FFE0DC', '#F6B0AC', '#F2B93B', 'antenna', 'none', 'dots', ['beetle']]),
    A('jerapah_bunga', 'Jerapah Bunga', 'tokoh', 'land', 'mamalia', ['#F7C95C', '#FFE6A8', '#B07C1F', '#FFF6DC', '#F79BC0', '#F58AB4', 'nubs', 'long', 'patches', ['ossicones', 'flower']])
  ];

  var BY_ID = {};
  ANIMALS.forEach(function (a) { BY_ID[a.id] = a; });
  /* alias ejaan: id lama 'kakak_tua' tetap dipakai untuk data anak yang sudah tersimpan */
  if (BY_ID.kakak_tua) BY_ID.kakatua = BY_ID.kakak_tua;

  function animal(id) { return BY_ID[id] || ANIMALS[0]; }

  /* ---------- fase per tipe ---------- */
  function phasesFor(a) {
    if (a.archetype === 'mamalia') return [
      { id: 'bayi', name: 'Bayi', min: 0, max: T_REMAJA },
      { id: 'remaja', name: 'Remaja', min: T_REMAJA, max: T_DEWASA },
      { id: 'dewasa', name: 'Dewasa', min: T_DEWASA, max: null }
    ];
    if (a.archetype === 'metamorfosis') return [
      { id: 'telur', name: 'Telur', min: 0, max: T_BAYI },
      { id: 'ulat', name: 'Ulat', min: T_BAYI, max: T_DEWASA },
      { id: 'dewasa', name: 'Dewasa', min: T_DEWASA, max: null }
    ];
    return [
      { id: 'telur', name: 'Telur', min: 0, max: T_BAYI },
      { id: 'bayi', name: 'Bayi', min: T_BAYI, max: T_REMAJA },
      { id: 'remaja', name: 'Remaja', min: T_REMAJA, max: T_DEWASA },
      { id: 'dewasa', name: 'Dewasa', min: T_DEWASA, max: null }
    ];
  }

  var HINTS = {
    telur: 'Masih berupa telur. Kebaikan hari ini menghangatkannya.',
    ulat: 'Telur menetas menjadi ulat. Terus berbuat baik agar ia dewasa!',
    bayi: 'Si kecil butuh kebaikan setiap hari. Ayo lapor kegiatan!',
    remaja: 'Ia tumbuh remaja. Terus semangat berbuat baik!',
    dewasa: 'Ia sudah dewasa dan gagah. Kebaikanmu menghiasi hidupnya.'
  };

  function phaseIndex(animalId, xp) {
    var ph = phasesFor(animal(animalId));
    var idx = 0;
    for (var i = 0; i < ph.length; i++) if ((xp || 0) >= ph[i].min) idx = i;
    return idx;
  }
  function phaseOf(animalId, xp) { return phasesFor(animal(animalId))[phaseIndex(animalId, xp)]; }
  function phaseInfo(animalId, xp) {
    var ph = phasesFor(animal(animalId));
    var i = phaseIndex(animalId, xp), cur = ph[i];
    if (cur.max == null) return { index: i, phase: cur, next: null, progress: 1, remaining: 0 };
    var span = cur.max - cur.min;
    return {
      index: i, phase: cur, next: ph[i + 1],
      progress: Math.max(0, Math.min(1, ((xp || 0) - cur.min) / span)),
      remaining: Math.max(0, cur.max - (xp || 0))
    };
  }

  /* ============================================================
     PRIMITIF GAMBAR
     ============================================================ */
  function shadow(y) { return '<ellipse cx="80" cy="' + y + '" rx="46" ry="7" fill="#000" opacity=".08"/>'; }
  function eye(cx, cy, r, style) {
    if (style === 'happy') {
      return '<path d="M' + (cx - r) + ' ' + cy + ' q' + r + ' ' + (-r * 1.15) + ' ' + (2 * r) + ' 0" stroke="#2B2B2B" stroke-width="3" fill="none" stroke-linecap="round"/>';
    }
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#2B2B2B"/>' +
      '<circle cx="' + (cx - r * 0.3) + '" cy="' + (cy - r * 0.35) + '" r="' + (r * 0.32) + '" fill="#fff"/>';
  }
  function smile(cx, cy, w) {
    return '<path d="M' + (cx - w / 2) + ' ' + cy + ' q' + w / 2 + ' ' + (w * 0.55) + ' ' + w + ' 0" stroke="#7A4A3A" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  }
  function cheeks(cx, cy, r, color) {
    return '<ellipse cx="' + (cx - r * 2.1) + '" cy="' + cy + '" rx="' + (r * 0.7) + '" ry="' + (r * 0.45) + '" fill="' + color + '" opacity=".55"/>' +
      '<ellipse cx="' + (cx + r * 2.1) + '" cy="' + cy + '" rx="' + (r * 0.7) + '" ry="' + (r * 0.45) + '" fill="' + color + '" opacity=".55"/>';
  }
  function crown(cx, cy) {
    return '<g class="pet-crown">' +
      '<path d="M' + (cx - 17) + ' ' + cy + ' l4 -14 l7 8 l6 -13 l6 13 l7 -8 l4 14 z" fill="#F6C445" stroke="#D99A17" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="' + (cx - 13) + '" cy="' + cy + '" r="2.6" fill="#E4574C"/>' +
      '<circle cx="' + cx + '" cy="' + (cy - 1) + '" r="2.8" fill="#3B82C4"/>' +
      '<circle cx="' + (cx + 13) + '" cy="' + cy + '" r="2.6" fill="#E4574C"/>' +
      '</g>';
  }
  function sparkles() {
    var s = '<g class="pet-spark">';
    var pts = [[22, 46, 4], [138, 56, 3.4], [30, 96, 2.6], [132, 106, 3.8], [44, 30, 2.4], [120, 24, 2.8]];
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0], y = pts[i][1], r = pts[i][2];
      s += '<path d="M' + x + ' ' + (y - r) + ' L' + (x + r * 0.35) + ' ' + (y - r * 0.35) + ' L' + (x + r) + ' ' + y + ' L' + (x + r * 0.35) + ' ' + (y + r * 0.35) + ' L' + x + ' ' + (y + r) + ' L' + (x - r * 0.35) + ' ' + (y + r * 0.35) + ' L' + (x - r) + ' ' + y + ' L' + (x - r * 0.35) + ' ' + (y - r * 0.35) + ' Z" fill="' + (i % 2 ? '#FFD35C' : '#FFF1B8') + '"/>';
    }
    return s + '</g>';
  }

  /* ---------- telinga (hewan darat) ---------- */
  function ears(a, hx, hy, hr, stage) {
    var s = '';
    var t = a.ears;
    if (t === 'cat' || t === 'catSmall' || t === 'catBig') {
      var k = t === 'catSmall' ? 0.7 : (t === 'catBig' ? 1.25 : 1);
      var h = hr * 0.95 * k, w = hr * 0.85 * k;
      s += '<path d="M' + (hx - hr * 0.86) + ' ' + (hy - hr * 0.42) + ' l' + (-hr * 0.1) + ' ' + (-h) + ' l' + w + ' ' + (hr * 0.5) + ' z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" stroke-linejoin="round"/>';
      s += '<path d="M' + (hx + hr * 0.86) + ' ' + (hy - hr * 0.42) + ' l' + (hr * 0.1) + ' ' + (-h) + ' l' + (-w) + ' ' + (hr * 0.5) + ' z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" stroke-linejoin="round"/>';
    } else if (t === 'rabbit') {
      var rl = hr * 1.05, rw = hr * 0.3;
      s += '<ellipse cx="' + (hx - hr * 0.42) + '" cy="' + (hy - hr * 1.45) + '" rx="' + rw + '" ry="' + rl + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(-12 ' + (hx - hr * 0.42) + ' ' + (hy - hr * 1.05) + ')"/>';
      s += '<ellipse cx="' + (hx + hr * 0.42) + '" cy="' + (hy - hr * 1.45) + '" rx="' + rw + '" ry="' + rl + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(12 ' + (hx + hr * 0.42) + ' ' + (hy - hr * 1.05) + ')"/>';
      s += '<ellipse cx="' + (hx - hr * 0.42) + '" cy="' + (hy - hr * 1.38) + '" rx="' + (rw * 0.45) + '" ry="' + (rl * 0.64) + '" fill="' + a.cheek + '" transform="rotate(-12 ' + (hx - hr * 0.42) + ' ' + (hy - hr * 1.05) + ')"/>';
      s += '<ellipse cx="' + (hx + hr * 0.42) + '" cy="' + (hy - hr * 1.38) + '" rx="' + (rw * 0.45) + '" ry="' + (rl * 0.64) + '" fill="' + a.cheek + '" transform="rotate(12 ' + (hx + hr * 0.42) + ' ' + (hy - hr * 1.05) + ')"/>';
    } else if (t === 'round' || t === 'roundBig') {
      var rr = hr * (t === 'roundBig' ? 0.55 : 0.4);
      s += '<circle cx="' + (hx - hr * 0.8) + '" cy="' + (hy - hr * 0.72) + '" r="' + rr + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/>';
      s += '<circle cx="' + (hx + hr * 0.8) + '" cy="' + (hy - hr * 0.72) + '" r="' + rr + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/>';
      s += '<circle cx="' + (hx - hr * 0.8) + '" cy="' + (hy - hr * 0.72) + '" r="' + (rr * 0.5) + '" fill="' + a.belly + '"/>';
      s += '<circle cx="' + (hx + hr * 0.8) + '" cy="' + (hy - hr * 0.72) + '" r="' + (rr * 0.5) + '" fill="' + a.belly + '"/>';
    } else if (t === 'floppy') {
      s += '<ellipse cx="' + (hx - hr * 0.95) + '" cy="' + (hy - hr * 0.08) + '" rx="' + (hr * 0.34) + '" ry="' + (hr * 0.6) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(24 ' + (hx - hr * 0.9) + ' ' + (hy - hr * 0.1) + ')"/>';
      s += '<ellipse cx="' + (hx + hr * 0.95) + '" cy="' + (hy - hr * 0.08) + '" rx="' + (hr * 0.34) + '" ry="' + (hr * 0.6) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(-24 ' + (hx + hr * 0.9) + ' ' + (hy - hr * 0.1) + ')"/>';
    } else if (t === 'nubs') {
      s += '<ellipse cx="' + (hx - hr * 0.78) + '" cy="' + (hy - hr * 0.82) + '" rx="' + (hr * 0.26) + '" ry="' + (hr * 0.34) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(-20 ' + (hx - hr * 0.78) + ' ' + (hy - hr * 0.82) + ')"/>';
      s += '<ellipse cx="' + (hx + hr * 0.78) + '" cy="' + (hy - hr * 0.82) + '" rx="' + (hr * 0.26) + '" ry="' + (hr * 0.34) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(20 ' + (hx + hr * 0.78) + ' ' + (hy - hr * 0.82) + ')"/>';
    } else if (t === 'tufts') {
      s += '<path d="M' + (hx - hr * 0.72) + ' ' + (hy - hr * 0.72) + ' l-4 -12 l12 4 z" fill="' + a.dark + '"/>';
      s += '<path d="M' + (hx + hr * 0.72) + ' ' + (hy - hr * 0.72) + ' l4 -12 l-12 4 z" fill="' + a.dark + '"/>';
    } else if (t === 'antenna' || t === 'longantenna') {
      var len = t === 'longantenna' ? 26 : 16;
      s += '<path d="M' + (hx - 7) + ' ' + (hy - hr * 0.85) + ' q-6 -' + len + ' -16 -' + (len + 4) + '" stroke="' + a.dark + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
      s += '<path d="M' + (hx + 7) + ' ' + (hy - hr * 0.85) + ' q6 -' + len + ' 16 -' + (len + 4) + '" stroke="' + a.dark + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
      s += '<circle cx="' + (hx - 23) + '" cy="' + (hy - hr * 0.85 - len - 3) + '" r="2.6" fill="' + a.dark + '"/>';
      s += '<circle cx="' + (hx + 23) + '" cy="' + (hy - hr * 0.85 - len - 3) + '" r="2.6" fill="' + a.dark + '"/>';
    }
    /* extras telinga */
    if (a.extras.indexOf('horns') >= 0) {
      s += '<path d="M' + (hx - hr * 0.5) + ' ' + (hy - hr * 0.86) + ' q-8 -10 -3 -14 q6 6 8 10 z" fill="#E9DCC2" stroke="' + a.dark + '" stroke-width="1.8"/>';
      s += '<path d="M' + (hx + hr * 0.5) + ' ' + (hy - hr * 0.86) + ' q8 -10 3 -14 q-6 6 -8 10 z" fill="#E9DCC2" stroke="' + a.dark + '" stroke-width="1.8"/>';
    }
    if (a.extras.indexOf('ossicones') >= 0) {
      s += '<line x1="' + (hx - 7) + '" y1="' + (hy - hr * 0.9) + '" x2="' + (hx - 9) + '" y2="' + (hy - hr * 1.35) + '" stroke="' + a.dark + '" stroke-width="3.4" stroke-linecap="round"/>';
      s += '<line x1="' + (hx + 7) + '" y1="' + (hy - hr * 0.9) + '" x2="' + (hx + 9) + '" y2="' + (hy - hr * 1.35) + '" stroke="' + a.dark + '" stroke-width="3.4" stroke-linecap="round"/>';
      s += '<circle cx="' + (hx - 9) + '" cy="' + (hy - hr * 1.38) + '" r="3" fill="' + a.accent + '"/>';
      s += '<circle cx="' + (hx + 9) + '" cy="' + (hy - hr * 1.38) + '" r="3" fill="' + a.accent + '"/>';
    }
    if (a.extras.indexOf('antler') >= 0 && stage >= 1) {
      var st = stage >= 2 ? 1 : 0.65;
      s += '<g stroke="#8A5E33" stroke-width="' + (3 * st) + '" fill="none" stroke-linecap="round">' +
        '<path d="M' + (hx - 11) + ' ' + (hy - hr * 0.85) + ' l' + (-5 * st) + ' ' + (-12 * st) + ' m0 0 l' + (-7 * st) + ' ' + (-2 * st) + ' m0 0 l' + (-2 * st) + ' ' + (-7 * st) + '"/>' +
        '<path d="M' + (hx + 11) + ' ' + (hy - hr * 0.85) + ' l' + (5 * st) + ' ' + (-12 * st) + ' m0 0 l' + (7 * st) + ' ' + (-2 * st) + ' m0 0 l' + (2 * st) + ' ' + (-7 * st) + '"/>' +
        '</g>';
    }
    if (a.extras.indexOf('crest') >= 0) {
      s += '<path d="M' + (hx - 6) + ' ' + (hy - hr * 0.9) + ' q-4 -15 2 -19 q6 6 3 11 q6 -7 11 -1 q-4 8 -9 10 z" fill="' + a.dark + '"/>';
    }
    if (a.extras.indexOf('comb') >= 0) {
      s += '<path d="M' + (hx - 8) + ' ' + (hy - hr * 0.88) + ' q0 -9 6 -9 q1 5 3 5 q2 -7 7 -6 q2 5 0 10 z" fill="#E4574C" stroke="#B23A31" stroke-width="1.5"/>';
    }
    return s;
  }

  /* ---------- ekor ---------- */
  function tail(a, bx, by, stage) {
    var t = a.tail;
    if (t === 'curl') return '<path d="M' + (bx + 28) + ' ' + (by + 8) + ' q26 4 22 -24" stroke="' + a.main + '" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M' + (bx + 28) + ' ' + (by + 8) + ' q26 4 22 -24" stroke="' + a.dark + '" stroke-width="9" fill="none" stroke-linecap="round" opacity=".18"/>';
    if (t === 'puff') return '<circle cx="' + (bx + 32) + '" cy="' + (by + 12) + '" r="10" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="2"/>';
    if (t === 'fluff') return '<path d="M' + (bx + 26) + ' ' + (by + 6) + ' q20 -6 24 -26 q10 18 -6 32 z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/><path d="M' + (bx + 42) + ' ' + (by - 2) + ' q6 -8 6 -14 q6 8 0 16 z" fill="' + a.light + '"/>';
    if (t === 'fluffBig') return '<path d="M' + (bx + 22) + ' ' + (by + 2) + ' q30 -4 34 -34 q16 26 -4 44 q-10 6 -22 4 z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/><path d="M' + (bx + 44) + ' ' + (by - 12) + ' q10 -10 10 -20 q8 12 2 22 z" fill="' + a.light + '"/>';
    if (t === 'long') return '<path d="M' + (bx + 28) + ' ' + (by + 10) + ' q22 6 26 -16" stroke="' + a.main + '" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M' + (bx + 48) + ' ' + (by - 4) + ' q10 4 10 -8" stroke="' + a.dark + '" stroke-width="5" fill="none" stroke-linecap="round"/>';
    if (t === 'thin') return '<path d="M' + (bx + 28) + ' ' + (by + 10) + ' q20 6 22 -14" stroke="' + a.dark + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
    if (t === 'stub') return '<ellipse cx="' + (bx + 30) + '" cy="' + (by + 14) + '" rx="8" ry="6" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/>';
    if (t === 'feather') return '<path d="M' + (bx + 24) + ' ' + (by + 16) + ' l24 -8 l-9 14 l12 3 l-24 8 z" fill="' + a.dark + '"/>';
    if (t === 'peacock') {
      return '<g>' +
        '<ellipse cx="' + (bx + 34) + '" cy="' + (by - 6) + '" rx="14" ry="26" fill="#2F8FD0" opacity=".9" transform="rotate(18 ' + (bx + 34) + ' ' + (by - 6) + ')"/>' +
        '<ellipse cx="' + (bx + 34) + '" cy="' + (by - 14) + '" rx="7" ry="12" fill="#F6C445" transform="rotate(18 ' + (bx + 34) + ' ' + (by - 14) + ')"/>' +
        '<circle cx="' + (bx + 34) + '" cy="' + (by - 16) + '" r="4" fill="#3B82C4"/>' +
        '</g>';
    }
    if (t === 'shark') return '<path d="M' + (bx + 34) + ' ' + (by + 2) + ' l24 -18 l-4 20 l8 12 z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/>';
    if (t === 'dolphin') return '<path d="M' + (bx + 32) + ' ' + (by + 4) + ' q18 -16 8 -34 q16 10 12 30 q-2 8 -12 10 z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/>';
    if (t === 'whale') return '<path d="M' + (bx + 36) + ' ' + (by + 4) + ' l24 -16 l-6 18 l10 8 z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/>';
    if (t === 'fin') return '<path d="M' + (bx + 28) + ' ' + (by + 6) + ' l24 -14 l-8 18 l10 12 z" fill="' + a.dark + '" opacity=".9"/>';
    if (t === 'flipper') return '<ellipse cx="' + (bx + 34) + '" cy="' + (by + 16) + '" rx="12" ry="6" fill="' + a.dark + '" transform="rotate(-24 ' + (bx + 34) + ' ' + (by + 16) + ')"/>';
    if (t === 'tentacle') return '<path d="M' + (bx - 4) + ' ' + (by + 30) + ' q-6 12 2 16 q8 4 10 -4 M' + (bx + 18) + ' ' + (by + 30) + ' q6 14 -2 18 q-8 2 -10 -6" stroke="' + a.main + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
    return '';
  }

  /* ---------- pola tubuh ---------- */
  function pattern(a, bx, by, rx, ry, stage) {
    var p = a.pattern, s = '';
    if (p === 'stripes') {
      s += '<path d="M' + (bx - rx * 0.6) + ' ' + (by - ry * 0.15) + ' q' + (rx * 0.6) + ' ' + (ry * 0.35) + ' ' + (rx * 1.2) + ' 0" stroke="' + a.dark + '" stroke-width="4" fill="none" opacity=".4" stroke-linecap="round"/>';
      s += '<path d="M' + (bx - rx * 0.5) + ' ' + (by + ry * 0.3) + ' q' + (rx * 0.5) + ' ' + (ry * 0.3) + ' ' + (rx * 1.0) + ' 0" stroke="' + a.dark + '" stroke-width="4" fill="none" opacity=".32" stroke-linecap="round"/>';
      s += '<path d="M' + (bx - rx * 0.28) + ' ' + (by - ry * 0.98) + ' l' + (rx * 0.06) + ' ' + (ry * 0.3) + ' M' + (bx + rx * 0.12) + ' ' + (by - ry * 1.0) + ' l' + (-rx * 0.04) + ' ' + (ry * 0.3) + '" stroke="' + a.dark + '" stroke-width="4" opacity=".4" stroke-linecap="round"/>';
    } else if (p === 'spots') {
      s += '<circle cx="' + (bx - rx * 0.35) + '" cy="' + (by - 2) + '" r="3.4" fill="' + a.belly + '"/><circle cx="' + (bx + rx * 0.3) + '" cy="' + (by + 6) + '" r="3" fill="' + a.belly + '"/><circle cx="' + (bx + rx * 0.14) + '" cy="' + (by - 12) + '" r="2.6" fill="' + a.belly + '"/>';
    } else if (p === 'patches') {
      s += '<ellipse cx="' + (bx - rx * 0.4) + '" cy="' + (by - 6) + '" rx="' + (rx * 0.3) + '" ry="' + (ry * 0.34) + '" fill="' + a.dark + '" opacity=".55"/>';
      s += '<ellipse cx="' + (bx + rx * 0.36) + '" cy="' + (by + 10) + '" rx="' + (rx * 0.26) + '" ry="' + (ry * 0.28) + '" fill="' + a.dark + '" opacity=".5"/>';
      s += '<ellipse cx="' + (bx + rx * 0.3) + '" cy="' + (by - 20) + '" rx="' + (rx * 0.18) + '" ry="' + (ry * 0.2) + '" fill="' + a.dark + '" opacity=".45"/>';
    } else if (p === 'scales') {
      for (var i = 0; i < 4; i++) s += '<path d="M' + (bx - 18 + i * 10) + ' ' + (by - 8 - (i % 2) * 6) + ' q5 5 0 10" stroke="' + a.dark + '" stroke-width="2" fill="none" opacity=".5"/>';
    } else if (p === 'beestripes') {
      s += '<path d="M' + (bx - 22) + ' ' + (by - 30) + ' h14 M' + (bx - 24) + ' ' + (by - 14) + ' h12 M' + (bx - 22) + ' ' + (by + 2) + ' h14" stroke="#2E3238" stroke-width="5" opacity=".75" stroke-linecap="round"/>';
    } else if (p === 'dots') {
      s += '<circle cx="' + (bx - 14) + '" cy="' + (by - 14) + '" r="4" fill="#2E3238"/><circle cx="' + (bx + 6) + '" cy="' + (by - 20) + '" r="3.4" fill="#2E3238"/><circle cx="' + (bx - 4) + '" cy="' + (by + 4) + '" r="3" fill="#2E3238"/>';
    }
    return s;
  }

  /* ---------- extras: belakang & depan ---------- */
  function extrasBack(a, bx, by, brx, bry, hx, hy, hr, stage) {
    var s = '';
    var e = a.extras;
    if (e.indexOf('cape') >= 0) {
      /* jubah pahlawan di belakang badan (mulai remaja/dewasa agar gagah) */
      s += '<path d="M' + (bx - brx * 0.72) + ' ' + (by - bry * 0.55) + ' Q' + (bx - brx * 1.35) + ' ' + (by + bry * 0.35) + ' ' + (bx - brx * 1.0) + ' ' + (by + bry * 0.98) + ' L' + (bx + brx * 1.0) + ' ' + (by + bry * 0.98) + ' Q' + (bx + brx * 1.35) + ' ' + (by + bry * 0.35) + ' ' + (bx + brx * 0.72) + ' ' + (by - bry * 0.55) + ' Z" fill="' + a.accent + '" stroke="' + a.dark + '" stroke-width="2.2" opacity=".95"/>';
      s += '<path d="M' + (bx - brx * 0.7) + ' ' + (by + bry * 0.2) + ' Q' + bx + ' ' + (by + bry * 0.5) + ' ' + (bx + brx * 0.7) + ' ' + (by + bry * 0.2) + '" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none"/>';
    }
    if (e.indexOf('batwings') >= 0) {
      s += '<path d="M' + (bx - 24) + ' ' + (by - 10) + ' q-34 4 -40 26 q12 -4 16 2 q4 -8 12 -4 z" fill="' + a.dark + '" stroke="' + a.main + '" stroke-width="2"/>';
      s += '<path d="M' + (bx + 24) + ' ' + (by - 10) + ' q34 4 40 26 q-12 -4 -16 2 q-4 -8 -12 -4 z" fill="' + a.dark + '" stroke="' + a.main + '" stroke-width="2"/>';
    }
    if (e.indexOf('shell') >= 0) {
      s += '<ellipse cx="' + bx + '" cy="' + (by + 4) + '" rx="' + (brx + 12) + '" ry="' + (bry + 8) + '" fill="' + a.dark + '" stroke="#3F5B2B" stroke-width="3"/>';
      s += '<ellipse cx="' + bx + '" cy="' + (by + 2) + '" rx="' + (brx + 4) + '" ry="' + (bry + 2) + '" fill="' + a.light + '" opacity=".7"/>';
      s += '<path d="M' + (bx - brx + 4) + ' ' + (by - 4) + ' h' + (brx * 2 - 8) + ' M' + (bx - brx + 6) + ' ' + (by + 14) + ' h' + (brx * 2 - 12) + '" stroke="' + a.dark + '" stroke-width="2" opacity=".55"/>';
    }
    if (e.indexOf('wool') >= 0) {
      for (var i = 0; i < 6; i++) {
        var ang = i * 60 * Math.PI / 180;
        s += '<circle cx="' + (bx + Math.cos(ang) * (brx * 0.9)) + '" cy="' + (by + Math.sin(ang) * (bry * 0.8)) + '" r="' + (hr * 0.42) + '" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="1.6"/>';
      }
    }
    if (e.indexOf('sharkfin') >= 0 && stage >= 1) {
      s += '<path d="M' + (bx - 16) + ' ' + (by - bry + 4) + ' l8 -22 l10 22 z" fill="' + a.dark + '"/>';
    }
    if (e.indexOf('blowhole') >= 0) {
      s += '<path d="M' + (bx - 4) + ' ' + (by - bry - 2) + ' q-6 -10 0 -14 q6 6 4 14 M' + (bx + 6) + ' ' + (by - bry - 2) + ' q6 -10 0 -14 q-6 6 -4 14" stroke="#8FD3F5" stroke-width="3" fill="none" stroke-linecap="round"/>';
    }
    return s;
  }

  function extrasFront(a, hx, hy, hr, bx, by, brx, bry, stage, eyesStyle) {
    var s = '';
    var e = a.extras;
    if (e.indexOf('mane') >= 0 && stage >= 1) {
      for (var i = 0; i < 7; i++) {
        var ang = (200 + i * 23) * Math.PI / 180;
        s += '<circle cx="' + (hx + Math.cos(ang) * (hr * 1.08)) + '" cy="' + (hy + Math.sin(ang) * (hr * 1.08)) + '" r="' + (hr * 0.34) + '" fill="#B5711E" stroke="#8A5A12" stroke-width="1.5"/>';
      }
    }
    if (e.indexOf('trunk') >= 0) {
      s += '<path d="M' + (hx - 3) + ' ' + (hy + hr * 0.4) + ' q-4 ' + (hr * 0.9) + ' 6 ' + (hr * 1.15) + ' q10 2 8 -6" stroke="' + a.main + '" stroke-width="11" fill="none" stroke-linecap="round"/>';
      s += '<path d="M' + (hx - 3) + ' ' + (hy + hr * 0.4) + ' q-4 ' + (hr * 0.9) + ' 6 ' + (hr * 1.15) + ' q10 2 8 -6" stroke="' + a.dark + '" stroke-width="2" fill="none" stroke-linecap="round" opacity=".5"/>';
    }
    if (e.indexOf('tusks') >= 0) {
      s += '<path d="M' + (hx - 12) + ' ' + (hy + hr * 0.5) + ' q-2 12 4 14 q1 -8 -1 -14 z" fill="#F7F2E4" stroke="#B9AF9C" stroke-width="1.2"/>';
      s += '<path d="M' + (hx + 12) + ' ' + (hy + hr * 0.5) + ' q2 12 -4 14 q-1 -8 1 -14 z" fill="#F7F2E4" stroke="#B9AF9C" stroke-width="1.2"/>';
    }
    if (e.indexOf('goatee') >= 0 && stage >= 1) {
      s += '<path d="M' + (hx - 4) + ' ' + (hy + hr * 0.62) + ' q4 14 8 0 z" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="1.2"/>';
    }
    if (e.indexOf('snout') >= 0) {
      s += '<ellipse cx="' + hx + '" cy="' + (hy + hr * 0.42) + '" rx="' + (hr * 0.72) + '" ry="' + (hr * 0.36) + '" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="1.6"/>';
    }
    if (e.indexOf('eyepatch') >= 0) {
      s += '<ellipse cx="' + (hx - hr * 0.45) + '" cy="' + (hy - 2) + '" rx="' + (hr * 0.34) + '" ry="' + (hr * 0.4) + '" fill="' + a.dark + '"/>';
      s += '<ellipse cx="' + (hx + hr * 0.45) + '" cy="' + (hy - 2) + '" rx="' + (hr * 0.34) + '" ry="' + (hr * 0.4) + '" fill="' + a.dark + '"/>';
    }
    if (e.indexOf('bigeyes') >= 0) {
      s += '<circle cx="' + (hx - hr * 0.4) + '" cy="' + (hy - 2) + '" r="' + (hr * 0.42) + '" fill="#FFF7E0" stroke="' + a.dark + '" stroke-width="2"/>';
      s += '<circle cx="' + (hx + hr * 0.4) + '" cy="' + (hy - 2) + '" r="' + (hr * 0.42) + '" fill="#FFF7E0" stroke="' + a.dark + '" stroke-width="2"/>';
      s += '<circle cx="' + (hx - hr * 0.4) + '" cy="' + (hy - 2) + '" r="' + (hr * 0.2) + '" fill="#2B2B2B"/>';
      s += '<circle cx="' + (hx + hr * 0.4) + '" cy="' + (hy - 2) + '" r="' + (hr * 0.2) + '" fill="#2B2B2B"/>';
    }
    if (e.indexOf('pouch') >= 0) {
      s += '<path d="M' + (hx + hr * 0.7) + ' ' + (hy + 2) + ' q16 4 10 16 q-8 8 -14 0 z" fill="' + a.accent + '" stroke="' + a.dark + '" stroke-width="1.6"/>';
    }
    /* ---------- kostum pahlawan ---------- */
    if (e.indexOf('mask') >= 0) {
      s += '<path d="M' + (hx - hr * 0.82) + ' ' + (hy - hr * 0.22) + ' q' + (hr * 0.82) + ' -' + (hr * 0.3) + ' ' + (hr * 1.64) + ' 0 q' + (hr * 0.12) + ' ' + (hr * 0.52) + ' -' + (hr * 0.52) + ' ' + (hr * 0.44) + ' q-' + (hr * 0.3) + ' -' + (hr * 0.12) + ' -' + (hr * 0.6) + ' 0 q-' + (hr * 0.64) + ' 0.08 -' + (hr * 0.52) + ' -' + (hr * 0.44) + ' z" fill="' + a.accent + '" opacity=".9" stroke="' + a.dark + '" stroke-width="1.6"/>';
    }
    if (e.indexOf('robot') >= 0) {
      s += '<line x1="' + hx + '" y1="' + (hy - hr) + '" x2="' + hx + '" y2="' + (hy - hr - 13) + '" stroke="' + a.dark + '" stroke-width="3.2"/>';
      s += '<circle cx="' + hx + '" cy="' + (hy - hr - 16) + '" r="4.4" fill="#E4574C" stroke="' + a.dark + '" stroke-width="1.6"/>';
      s += '<rect x="' + (bx - 13) + '" y="' + (by - 9) + '" width="26" height="19" rx="5" fill="#D6F0FF" stroke="' + a.dark + '" stroke-width="1.8"/>';
      s += '<circle cx="' + (bx - 6) + '" cy="' + (by + 1) + '" r="2.8" fill="#E4574C"/><circle cx="' + (bx + 6) + '" cy="' + (by + 1) + '" r="2.8" fill="#2E9E6B"/>';
    }
    if (e.indexOf('gem') >= 0) {
      s += '<path d="M' + bx + ' ' + (by - 16) + ' l9 11 l-9 15 l-9 -15 z" fill="#7FD8FF" stroke="#3B82C4" stroke-width="1.8" stroke-linejoin="round"/>';
      s += '<path d="M' + (bx - 4) + ' ' + (by - 9) + ' l4 -4" stroke="#FFFFFF" stroke-width="2" opacity=".85"/>';
    }
    /* ---------- kostum putri & peri ---------- */
    if (e.indexOf('tiara') >= 0) {
      s += '<path d="M' + (hx - 15) + ' ' + (hy - hr + 1) + ' l3 -12 l6 6 l6 -12 l6 12 l6 -6 l3 12 z" fill="#F7D154" stroke="#D99A17" stroke-width="1.8" stroke-linejoin="round"/>';
      s += '<circle cx="' + hx + '" cy="' + (hy - hr - 5) + '" r="3" fill="#F58AB4"/><circle cx="' + (hx - 10) + '" cy="' + (hy - hr) + '" r="2" fill="#7FD8FF"/><circle cx="' + (hx + 10) + '" cy="' + (hy - hr) + '" r="2" fill="#7FD8FF"/>';
    }
    if (e.indexOf('unicorn') >= 0) {
      s += '<path d="M' + hx + ' ' + (hy - hr * 0.85) + ' l6 -24 l6 24 z" fill="#F7D154" stroke="#D99A17" stroke-width="1.8" stroke-linejoin="round"/>';
      s += '<path d="M' + (hx + 1) + ' ' + (hy - hr * 0.82) + ' l4 -8 M' + (hx + 5) + ' ' + (hy - hr * 0.92) + ' l-3 -9" stroke="#FFF1B8" stroke-width="1.8" fill="none"/>';
    }
    if (e.indexOf('bow') >= 0) {
      s += '<g transform="translate(' + (hx + hr * 0.62) + ',' + (hy - hr * 0.92) + ') rotate(20)">' +
        '<path d="M0 0 q-12 -9 -16 0 q4 9 16 0 z" fill="#F58AB4" stroke="#C7527F" stroke-width="1.6"/>' +
        '<path d="M0 0 q12 -9 16 0 q-4 9 -16 0 z" fill="#F58AB4" stroke="#C7527F" stroke-width="1.6"/>' +
        '<circle r="3.6" fill="#E26B9B" stroke="#C7527F" stroke-width="1.2"/></g>';
    }
    if (e.indexOf('flower') >= 0) {
      var fx = hx - hr * 0.68, fy = hy - hr * 0.95;
      s += '<g transform="translate(' + fx + ',' + fy + ')">';
      for (var p = 0; p < 5; p++) {
        var pa = p * 72 * Math.PI / 180;
        s += '<circle cx="' + (Math.cos(pa) * 5.2) + '" cy="' + (Math.sin(pa) * 5.2) + '" r="4.2" fill="#FFFFFF" stroke="#F58AB4" stroke-width="1.4"/>';
      }
      s += '<circle r="3.4" fill="#F7D154" stroke="#D99A17" stroke-width="1.2"/></g>';
    }
    return s;
  }

  /* ---------- wajah hewan darat/burung ---------- */
  function landFace(a, hx, hy, hr, stage) {
    var s = '';
    var big = a.extras.indexOf('bigeyes') >= 0;
    var ey = hy - 2, ex = hr * 0.4, er = Math.max(3.4, hr * 0.17);
    if (!big) {
      s += eye(hx - hr * 0.42, ey, er, stage >= 2 ? 'happy' : null) + eye(hx + hr * 0.42, ey, er, stage >= 2 ? 'happy' : null);
    }
    s += cheeks(hx, hy + hr * 0.22, hr * 0.2, a.cheek);
    if (a.kind === 'bird') {
      s += '<path d="M' + (hx - hr * 0.28) + ' ' + (hy + hr * 0.1) + ' l' + (hr * 0.28) + ' ' + (hr * 0.24) + ' l' + (hr * 0.28) + ' ' + (-hr * 0.24) + ' z" fill="' + a.accent + '" stroke="' + a.dark + '" stroke-width="1.4" stroke-linejoin="round"/>';
    } else if (a.kind === 'frog') {
      s += smile(hx, hy + hr * 0.3, hr * 0.9);
    } else {
      s += smile(hx, hy + hr * 0.18, hr * 0.42);
      if (a.kind === 'land' && (a.ears === 'cat' || a.ears === 'catSmall' || a.ears === 'catBig' || a.ears === 'round' || a.ears === 'rabbit')) {
        s += '<path d="M' + (hx - 3.5) + ' ' + (hy + hr * 0.1) + ' h7 l-3.5 4 z" fill="' + a.dark + '"/>';
      }
    }
    return s;
  }

  /* ============================================================
     RENDER PER JENIS
     ============================================================ */
  function svgOpen(a, extraClass) {
    return '<svg class="pet-svg ' + (extraClass || '') + '" viewBox="0 0 160 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + a.name + '">';
  }

  function svgTelur(a, xp) {
    var info = phaseInfo(a.id, xp);
    var near = info.progress >= 0.78;
    var s = svgOpen(a, 'phase-telur');
    s += shadow(162);
    s += '<g class="pet-wobble">';
    s += '<path d="M80 42 C104 42 122 86 122 116 C122 142 102 158 80 158 C58 158 38 142 38 116 C38 86 56 42 80 42 Z" fill="' + a.light + '" stroke="' + a.main + '" stroke-width="3.5"/>';
    s += '<ellipse cx="66" cy="72" rx="12" ry="18" fill="#fff" opacity=".65" transform="rotate(-18 66 72)"/>';
    s += '<circle cx="98" cy="84" r="9" fill="' + a.main + '" opacity=".85"/>';
    s += '<circle cx="62" cy="108" r="6" fill="' + a.main + '" opacity=".8"/>';
    s += '<circle cx="102" cy="118" r="7" fill="' + a.main + '" opacity=".7"/>';
    s += '<circle cx="72" cy="138" r="5" fill="' + a.main + '" opacity=".75"/>';
    s += '<circle cx="96" cy="144" r="4" fill="' + a.main + '" opacity=".6"/>';
    if (near) {
      s += '<path d="M80 50 l-8 16 l9 6 l-7 14 l8 6 m0 -22 l9 -8 m-9 8 l10 6" stroke="' + a.dark + '" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/>';
      s += '<path d="M56 120 l8 4 l-4 8 l9 2 m46 -24 l-8 5 l5 8" stroke="' + a.dark + '" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".6"/>';
    }
    s += '</g></svg>';
    return s;
  }

  /* ulat (fase metamorfosis) */
  function svgUlat(a) {
    var s = svgOpen(a, 'phase-ulat');
    s += shadow(160);
    s += '<g class="pet-bob">';
    var cols = [a.main, a.light, a.main, a.light, a.main];
    for (var i = 0; i < 5; i++) {
      var cx = 38 + i * 23 - (i === 4 ? 0 : 0);
      var cy = 118 - Math.sin(i * 0.9) * 6;
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (i === 0 ? 20 : 17) + '" fill="' + cols[i] + '" stroke="' + a.dark + '" stroke-width="2.4"/>';
      if (i > 0) s += '<path d="M' + (cx - 5) + ' ' + (cy + 14) + ' v6 M' + (cx + 5) + ' ' + (cy + 14) + ' v6" stroke="' + a.dark + '" stroke-width="3" stroke-linecap="round"/>';
    }
    /* wajah di kepala (kiri) */
    s += eye(32, 114, 4.2, null) + eye(46, 114, 4.2, null);
    s += cheeks(39, 122, 4.5, a.cheek);
    s += smile(39, 121, 9);
    /* antena kecil */
    s += '<path d="M32 98 q-4 -8 -8 -10 M46 98 q4 -8 8 -10" stroke="' + a.dark + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    s += '</g></svg>';
    return s;
  }

  /* hewan darat (mamalia, reptil, kura-kura) */
  function svgLand(a, stage) {
    var s = svgOpen(a, 'phase-' + stage);
    var baby = stage === 0, adult = stage === 2;
    var hx = 80, hy = baby ? 104 : (adult ? 72 : 74);
    var hr = baby ? 30 : (adult ? 29 : 27);
    var bx = 80, by = baby ? 118 : 132;
    var brx = baby ? 36 : (adult ? 34 : 29), bry = baby ? 34 : (adult ? 38 : 34);
    if (a.kind === 'frog') { bry += 6; brx += 4; }
    if (adult) {
      s += '<defs><radialGradient id="glow-' + a.id + '" cx="50%" cy="55%" r="55%"><stop offset="0%" stop-color="#FFE27A" stop-opacity=".55"/><stop offset="100%" stop-color="#FFE27A" stop-opacity="0"/></radialGradient></defs>';
      s += '<circle cx="80" cy="108" r="78" fill="url(#glow-' + a.id + ')"/>';
    }
    s += shadow(adult ? 170 : 168);
    if (adult) s += sparkles();
    s += '<g class="pet-bob">';
    s += extrasBack(a, bx, by, brx, bry, hx, hy, hr, stage);
    s += tail(a, bx, by, stage);
    /* kaki / ekor bawah */
    if (a.kind === 'frog') {
      s += '<ellipse cx="' + (bx - 30) + '" cy="' + (by + bry - 2) + '" rx="14" ry="8" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.4"/>';
      s += '<ellipse cx="' + (bx + 30) + '" cy="' + (by + bry - 2) + '" rx="14" ry="8" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.4"/>';
    } else if (a.extras.indexOf('shell') >= 0) {
      s += '<ellipse cx="' + (bx - 26) + '" cy="' + (by + 16) + '" rx="10" ry="7" fill="' + a.dark + '"/>';
      s += '<ellipse cx="' + (bx + 26) + '" cy="' + (by + 16) + '" rx="10" ry="7" fill="' + a.dark + '"/>';
    } else {
      s += '<rect x="' + (bx - 18) + '" y="' + (by + bry - 6) + '" width="15" height="14" rx="6" fill="' + a.dark + '"/>';
      s += '<rect x="' + (bx + 3) + '" y="' + (by + bry - 6) + '" width="15" height="14" rx="6" fill="' + a.dark + '"/>';
    }
    /* badan */
    s += '<ellipse cx="' + bx + '" cy="' + by + '" rx="' + brx + '" ry="' + bry + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    if (a.extras.indexOf('shell') < 0) {
      s += '<ellipse cx="' + bx + '" cy="' + (by + 8) + '" rx="' + (brx * 0.62) + '" ry="' + (bry * 0.6) + '" fill="' + a.belly + '"/>';
      s += pattern(a, bx, by, brx, bry, stage);
    }
    /* tangan */
    if (!baby && a.extras.indexOf('shell') < 0) {
      s += '<ellipse cx="' + (bx - brx - 2) + '" cy="' + (by - 4) + '" rx="8" ry="13" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.5" transform="rotate(18 ' + (bx - brx) + ' ' + (by - 4) + ')"/>';
      s += '<ellipse cx="' + (bx + brx + 2) + '" cy="' + (by - 4) + '" rx="8" ry="13" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.5" transform="rotate(-18 ' + (bx + brx) + ' ' + (by - 4) + ')"/>';
    } else if (a.extras.indexOf('shell') < 0) {
      s += '<ellipse cx="' + (bx - brx + 4) + '" cy="' + (by + 2) + '" rx="7" ry="9" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/>';
      s += '<ellipse cx="' + (bx + brx - 4) + '" cy="' + (by + 2) + '" rx="7" ry="9" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2"/>';
    }
    /* kepala */
    s += ears(a, hx, hy, hr, stage);
    s += '<circle cx="' + hx + '" cy="' + hy + '" r="' + hr + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += '<ellipse cx="' + hx + '" cy="' + (hy + hr * 0.28) + '" rx="' + (hr * 0.58) + '" ry="' + (hr * 0.42) + '" fill="' + a.belly + '"/>';
    s += extrasFront(a, hx, hy, hr, bx, by, brx, bry, stage);
    s += landFace(a, hx, hy, hr, stage);
    if (adult) {
      if (a.extras.indexOf('tiara') < 0 && a.extras.indexOf('unicorn') < 0) s += crown(hx, hy - hr - 2);
      s += '<path d="M' + (hx - 22) + ' ' + (hy + 26) + ' q22 10 44 0 l5 10 q-27 11 -54 0 z" fill="#F6C445"/>';
      s += '<circle cx="' + hx + '" cy="' + (hy + 34) + '" r="5" fill="#E4574C"/>';
    } else if (!baby) {
      s += '<path d="M' + (hx - 20) + ' ' + (hy + 24) + ' q20 9 40 0 l4 9 q-24 10 -48 0 z" fill="#E4574C"/>';
      s += '<path d="M' + (hx + 14) + ' ' + (hy + 30) + ' l12 4 l-3 15 l-9 -4 z" fill="#C8413A"/>';
    }
    s += '</g></svg>';
    return s;
  }

  /* burung */
  function svgBird(a, stage) {
    var s = svgOpen(a, 'phase-' + stage);
    var baby = stage === 0, adult = stage === 2;
    var hx = 80, hy = baby ? 98 : (adult ? 70 : 72);
    var hr = baby ? 29 : (adult ? 28 : 26);
    var bx = 80, by = baby ? 122 : 130;
    var brx = baby ? 34 : (adult ? 34 : 30), bry = baby ? 33 : (adult ? 39 : 34);
    if (adult) {
      s += '<defs><radialGradient id="glow-' + a.id + '" cx="50%" cy="55%" r="55%"><stop offset="0%" stop-color="#FFE27A" stop-opacity=".55"/><stop offset="100%" stop-color="#FFE27A" stop-opacity="0"/></radialGradient></defs>';
      s += '<circle cx="80" cy="108" r="78" fill="url(#glow-' + a.id + ')"/>';
    }
    s += shadow(adult ? 170 : 166);
    if (adult) s += sparkles();
    s += '<g class="pet-bob">';
    if (a.tail !== 'none') s += tail(a, bx, by, stage);
    s += extrasBack(a, bx, by, brx, bry, hx, hy, hr, stage);
    /* kaki */
    if (a.id === 'penguin') {
      s += '<ellipse cx="' + (bx - 14) + '" cy="' + (by + bry - 2) + '" rx="12" ry="6" fill="' + a.accent + '"/>';
      s += '<ellipse cx="' + (bx + 14) + '" cy="' + (by + bry - 2) + '" rx="12" ry="6" fill="' + a.accent + '"/>';
    } else {
      s += '<path d="M' + (bx - 10) + ' ' + (by + bry - 8) + ' v14 M' + (bx + 10) + ' ' + (by + bry - 8) + ' v14" stroke="' + a.accent + '" stroke-width="3.6" stroke-linecap="round"/>';
      s += '<path d="M' + (bx - 16) + ' ' + (by + bry + 8) + ' h10 M' + (bx + 4) + ' ' + (by + bry + 8) + ' h10" stroke="' + a.accent + '" stroke-width="3.4" stroke-linecap="round"/>';
    }
    /* badan */
    s += '<ellipse cx="' + bx + '" cy="' + by + '" rx="' + brx + '" ry="' + bry + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += '<ellipse cx="' + bx + '" cy="' + (by + 8) + '" rx="' + (brx * 0.62) + '" ry="' + (bry * 0.6) + '" fill="' + a.belly + '"/>';
    if (a.pattern !== 'none') s += pattern(a, bx, by, brx, bry, stage);
    /* sayap */
    s += '<path d="M' + (bx - brx + 4) + ' ' + (by - 8) + ' q-18 6 -20 24 q12 -4 22 2 z" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="2.2"/>';
    s += '<path d="M' + (bx + brx - 4) + ' ' + (by - 8) + ' q18 6 20 24 q-12 -4 -22 2 z" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="2.2"/>';
    /* kepala */
    s += ears(a, hx, hy, hr, stage);
    s += '<circle cx="' + hx + '" cy="' + hy + '" r="' + hr + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += '<ellipse cx="' + hx + '" cy="' + (hy + hr * 0.28) + '" rx="' + (hr * 0.58) + '" ry="' + (hr * 0.42) + '" fill="' + a.belly + '"/>';
    if (a.id === 'penguin') {
      s += '<ellipse cx="' + hx + '" cy="' + (hy + 4) + '" rx="' + (hr * 0.72) + '" ry="' + (hr * 0.8) + '" fill="#FAFAFA"/>';
    }
    s += extrasFront(a, hx, hy, hr, bx, by, brx, bry, stage);
    s += landFace(a, hx, hy, hr, stage);
    if (adult) {
      if (a.extras.indexOf('tiara') < 0 && a.extras.indexOf('unicorn') < 0) s += crown(hx, hy - hr - 2);
      s += '<path d="M' + (hx - 16) + ' ' + (hy + 28) + ' q16 8 32 0 l4 9 q-20 9 -40 0 z" fill="#F6C445"/>';
    }
    s += '</g></svg>';
    return s;
  }

  /* ikan & hewan laut */
  function svgFish(a, stage) {
    var s = svgOpen(a, 'phase-' + stage);
    var baby = stage === 0, adult = stage === 2;
    var cx = 74, cy = 108;
    var rx = baby ? 36 : (adult ? 48 : 42), ry = baby ? 26 : (adult ? 34 : 30);
    if (adult) {
      s += '<defs><radialGradient id="glow-' + a.id + '" cx="50%" cy="55%" r="55%"><stop offset="0%" stop-color="#FFE27A" stop-opacity=".55"/><stop offset="100%" stop-color="#FFE27A" stop-opacity="0"/></radialGradient></defs>';
      s += '<circle cx="80" cy="108" r="78" fill="url(#glow-' + a.id + ')"/>';
    }
    s += '<ellipse cx="80" cy="' + (cy + ry + 14) + '" rx="46" ry="7" fill="#000" opacity=".08"/>';
    if (adult) s += sparkles();
    s += '<g class="pet-bob">';
    /* sirip ekor */
    if (a.tail === 'shark') s += '<path d="M' + (cx + rx - 6) + ' ' + cy + ' l28 -20 l-6 22 l10 14 z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.4"/>';
    else if (a.tail === 'dolphin') s += '<path d="M' + (cx + rx - 8) + ' ' + cy + ' q14 -2 16 -22 q14 10 8 26 z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.4"/>';
    else if (a.tail === 'whale') s += '<path d="M' + (cx + rx - 6) + ' ' + cy + ' l30 6 l-10 10 l14 12 l-34 -8 z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.4"/>';
    else if (a.tail === 'flipper') s += '<ellipse cx="' + (cx + rx - 2) + '" cy="' + (cy + ry - 8) + '" rx="16" ry="7" fill="' + a.dark + '" transform="rotate(-20 ' + (cx + rx) + ' ' + (cy + ry) + ')"/>';
    else if (a.tail === 'tentacle') s += '';
    else s += '<path d="M' + (cx + rx - 8) + ' ' + cy + ' l26 -18 l-8 20 l7 16 z" fill="' + a.dark + '"/>';
    /* badan */
    s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += '<ellipse cx="' + cx + '" cy="' + (cy + ry * 0.35) + '" rx="' + (rx * 0.66) + '" ry="' + (ry * 0.46) + '" fill="' + a.belly + '"/>';
    if (a.extras.indexOf('shell') >= 0) {
      s += '<ellipse cx="' + cx + '" cy="' + (cy - 2) + '" rx="' + (rx * 0.86) + '" ry="' + (ry * 0.9) + '" fill="' + a.light + '" stroke="' + a.dark + '" stroke-width="2.6"/>';
      s += '<path d="M' + (cx - rx * 0.5) + ' ' + (cy - 10) + ' h' + (rx) + ' M' + (cx - rx * 0.55) + ' ' + (cy + 6) + ' h' + (rx * 1.1) + ' M' + (cx - rx * 0.4) + ' ' + (cy + 18) + ' h' + (rx * 0.8) + '" stroke="' + a.dark + '" stroke-width="2" opacity=".55"/>';
    }
    if (a.extras.indexOf('sharkfin') >= 0 && stage >= 1) {
      s += '<path d="M' + (cx - 8) + ' ' + (cy - ry + 4) + ' l10 -24 l12 24 z" fill="' + a.dark + '"/>';
    }
    if (a.tail === 'tentacle') {
      s += '<path d="M' + (cx - 26) + ' ' + (cy + ry - 6) + ' q-10 18 2 22 q10 2 12 -8 M' + (cx - 6) + ' ' + (cy + ry - 4) + ' q-6 20 4 24 q10 2 12 -10 M' + (cx + 14) + ' ' + (cy + ry - 6) + ' q8 18 -2 24 q-10 2 -12 -10" stroke="' + a.main + '" stroke-width="8" fill="none" stroke-linecap="round"/>';
    }
    /* sirip samping */
    if (a.tail !== 'tentacle' && a.id !== 'kepiting') {
      s += '<path d="M' + (cx - 10) + ' ' + (cy - ry + 8) + ' q10 -12 24 -4 q-10 8 -24 4 z" fill="' + a.dark + '" opacity=".85"/>';
    }
    /* mata & mulut (kiri) */
    s += eye(cx - rx * 0.55, cy - ry * 0.16, Math.max(3.6, ry * 0.16), adult ? 'happy' : null);
    s += cheeks(cx - rx * 0.35, cy + ry * 0.2, 5, a.cheek);
    s += '<path d="M' + (cx - rx * 0.92) + ' ' + (cy + ry * 0.22) + ' q6 6 12 0" stroke="#7A4A3A" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    if (a.extras.indexOf('blowhole') >= 0) {
      s += '<path d="M' + (cx + 4) + ' ' + (cy - ry - 4) + ' q-6 -10 0 -14 q6 6 4 14 M' + (cx + 14) + ' ' + (cy - ry - 4) + ' q6 -10 0 -14 q-6 6 -4 14" stroke="#8FD3F5" stroke-width="3" fill="none" stroke-linecap="round"/>';
    }
    if (adult) {
      s += crown(cx, cy - ry - 14);
      s += '<path d="M' + (cx - 14) + ' ' + (cy + ry - 4) + ' q14 8 28 0 l4 8 q-18 8 -36 0 z" fill="#F6C445"/>';
    }
    s += '</g></svg>';
    return s;
  }

  /* kepiting */
  function svgCrab(a, stage) {
    var s = svgOpen(a, 'phase-' + stage);
    var baby = stage === 0, adult = stage === 2;
    var cx = 80, cy = 112, rx = baby ? 32 : (adult ? 44 : 38), ry = baby ? 24 : (adult ? 30 : 27);
    if (adult) s += sparkles();
    s += '<ellipse cx="80" cy="' + (cy + ry + 14) + '" rx="46" ry="7" fill="#000" opacity=".08"/>';
    s += '<g class="pet-bob">';
    for (var i = -2; i <= 2; i++) {
      s += '<path d="M' + (cx + i * 14) + ' ' + (cy + ry - 6) + ' l' + (i * 6) + ' 16" stroke="' + a.dark + '" stroke-width="4" stroke-linecap="round"/>';
    }
    s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += '<ellipse cx="' + cx + '" cy="' + (cy + ry * 0.3) + '" rx="' + (rx * 0.6) + '" ry="' + (ry * 0.42) + '" fill="' + a.belly + '"/>';
    /* capit */
    s += '<path d="M' + (cx - rx - 6) + ' ' + (cy - 8) + ' q-18 -8 -22 -24 q12 2 16 10 q2 -10 -6 -18 q16 6 20 22 z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.4"/>';
    s += '<path d="M' + (cx + rx + 6) + ' ' + (cy - 8) + ' q18 -8 22 -24 q-12 2 -16 10 q-2 -10 6 -18 q-16 6 -20 22 z" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.4"/>';
    /* mata */
    s += '<line x1="' + (cx - 12) + '" y1="' + (cy - ry + 4) + '" x2="' + (cx - 14) + '" y2="' + (cy - ry - 10) + '" stroke="' + a.dark + '" stroke-width="4" stroke-linecap="round"/>';
    s += '<line x1="' + (cx + 12) + '" y1="' + (cy - ry + 4) + '" x2="' + (cx + 14) + '" y2="' + (cy - ry - 10) + '" stroke="' + a.dark + '" stroke-width="4" stroke-linecap="round"/>';
    s += eye(cx - 14, cy - ry - 14, 4.4, null) + eye(cx + 14, cy - ry - 14, 4.4, null);
    s += cheeks(cx, cy + 2, 5.5, a.cheek);
    s += smile(cx, cy + 6, 12);
    if (adult) s += crown(cx, cy - ry - 26);
    s += '</g></svg>';
    return s;
  }

  /* ular */
  function svgSnake(a, stage) {
    var s = svgOpen(a, 'phase-' + stage);
    var baby = stage === 0, adult = stage === 2;
    if (adult) s += sparkles();
    s += '<ellipse cx="80" cy="166" rx="46" ry="7" fill="#000" opacity=".08"/>';
    s += '<g class="pet-bob">';
    var body = 'M46 150 C30 120 52 96 80 114 C108 132 124 108 108 84 C100 72 84 72 78 86';
    s += '<path d="' + body + '" stroke="' + a.main + '" stroke-width="' + (baby ? 24 : 28) + '" fill="none" stroke-linecap="round"/>';
    s += '<path d="' + body + '" stroke="' + a.dark + '" stroke-width="' + (baby ? 24 : 28) + '" fill="none" stroke-linecap="round" opacity=".16"/>';
    s += '<path d="' + body + '" stroke="' + a.belly + '" stroke-width="' + (baby ? 8 : 10) + '" fill="none" stroke-linecap="round" opacity=".8"/>';
    s += '<ellipse cx="74" cy="76" rx="' + (baby ? 20 : 23) + '" ry="' + (baby ? 17 : 19) + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
    s += eye(67, 72, 4.6, adult ? 'happy' : null) + eye(83, 72, 4.6, adult ? 'happy' : null);
    s += cheeks(75, 82, 4.6, a.cheek);
    s += '<path d="M72 86 q6 7 12 0" stroke="#7A4A3A" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    s += '<path d="M70 92 l3 10 l3 -8 M80 92 l3 10 l3 -8" stroke="' + a.accent + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
    if (adult) s += crown(75, 50);
    s += '</g></svg>';
    return s;
  }

  /* serangga dewasa */
  function svgBug(a, stage) {
    var s = svgOpen(a, 'phase-' + stage);
    var adult = stage === 2;
    var b = a.extras;
    var cx = 80, cy = 112;
    if (adult) s += sparkles();
    s += '<ellipse cx="80" cy="164" rx="44" ry="7" fill="#000" opacity=".08"/>';
    s += '<g class="pet-bob">';
    if (b.indexOf('butterfly') >= 0) {
      var wing = '#E27BC2', wing2 = '#FFD1F0';
      s += '<path d="M80 110 C44 58 14 78 30 112 C14 138 46 152 80 124 Z" fill="' + wing + '" stroke="' + a.dark + '" stroke-width="2.6"/>';
      s += '<path d="M80 110 C116 58 146 78 130 112 C146 138 114 152 80 124 Z" fill="' + wing + '" stroke="' + a.dark + '" stroke-width="2.6"/>';
      s += '<circle cx="46" cy="98" r="8" fill="' + wing2 + '"/><circle cx="114" cy="98" r="8" fill="' + wing2 + '"/>';
      s += '<circle cx="44" cy="128" r="6" fill="' + wing2 + '"/><circle cx="116" cy="128" r="6" fill="' + wing2 + '"/>';
    } else if (b.indexOf('beewings') >= 0 || b.indexOf('dragonfly') >= 0) {
      var wc = b.indexOf('dragonfly') >= 0 ? '#CFF6F7' : '#E9F6FF';
      s += '<ellipse cx="52" cy="92" rx="24" ry="12" fill="' + wc + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(-20 52 92)" opacity=".9"/>';
      s += '<ellipse cx="108" cy="92" rx="24" ry="12" fill="' + wc + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(20 108 92)" opacity=".9"/>';
      s += '<ellipse cx="52" cy="116" rx="20" ry="9" fill="' + wc + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(16 52 116)" opacity=".8"/>';
      s += '<ellipse cx="108" cy="116" rx="20" ry="9" fill="' + wc + '" stroke="' + a.dark + '" stroke-width="2" transform="rotate(-16 108 116)" opacity=".8"/>';
    }
    if (a.extras.indexOf('ant') >= 0) {
      s += '<circle cx="80" cy="142" r="20" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.6"/>';
      s += '<circle cx="80" cy="116" r="15" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.6"/>';
      s += '<circle cx="80" cy="90" r="19" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.6"/>';
      for (var l = 0; l < 3; l++) {
        s += '<path d="M' + (60 - l * 2) + ' ' + (118 + l * 10) + ' l-14 ' + (l === 1 ? 2 : -6) + ' M' + (100 + l * 2) + ' ' + (118 + l * 10) + ' l14 ' + (l === 1 ? 2 : -6) + '" stroke="' + a.dark + '" stroke-width="2.6" stroke-linecap="round"/>';
      }
      s += '<path d="M72 74 q-6 -14 -14 -18 M88 74 q6 -14 14 -18" stroke="' + a.dark + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
      s += '<circle cx="55" cy="53" r="2.6" fill="' + a.dark + '"/><circle cx="105" cy="53" r="2.6" fill="' + a.dark + '"/>';
      s += eye(72, 88, 4.4, null) + eye(88, 88, 4.4, null);
      s += cheeks(80, 96, 4.6, a.cheek);
      s += smile(80, 95, 10);
      s += '<path d="M66 104 q-8 4 -12 12 M94 104 q8 4 12 12" stroke="' + a.dark + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    } else {
      /* badan kumbang/belalang */
      var rx = 30, ry = 34;
      /* kaki */
      s += '<path d="M' + (cx - rx + 2) + ' ' + (cy + 6) + ' l-16 8 M' + (cx + rx - 2) + ' ' + (cy + 6) + ' l16 8 M' + (cx - rx + 4) + ' ' + (cy + 24) + ' l-12 14 M' + (cx + rx - 4) + ' ' + (cy + 24) + ' l12 14" stroke="' + a.dark + '" stroke-width="4" stroke-linecap="round"/>';
      s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="3"/>';
      s += '<path d="M' + cx + ' ' + (cy - ry + 4) + ' v' + (ry * 2 - 8) + '" stroke="' + a.dark + '" stroke-width="2.4" opacity=".6"/>';
      if (a.pattern !== 'none') s += pattern(a, cx, cy, rx, ry, stage);
      /* kepala */
      s += '<circle cx="' + cx + '" cy="' + (cy - ry - 4) + '" r="17" fill="' + a.main + '" stroke="' + a.dark + '" stroke-width="2.6"/>';
      s += eye(cx - 7, cy - ry - 6, 4.2, null) + eye(cx + 7, cy - ry - 6, 4.2, null);
      s += cheeks(cx, cy - ry + 2, 4.2, a.cheek);
      s += smile(cx, cy - ry + 1, 8);
      if (a.ears === 'antenna' || a.ears === 'longantenna') {
        var len = a.ears === 'longantenna' ? 30 : 18;
        s += '<path d="M' + (cx - 6) + ' ' + (cy - ry - 18) + ' q-6 -' + len + ' -14 -' + (len + 4) + ' M' + (cx + 6) + ' ' + (cy - ry - 18) + ' q6 -' + len + ' 14 -' + (len + 4) + '" stroke="' + a.dark + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
        s += '<circle cx="' + (cx - 21) + '" cy="' + (cy - ry - 18 - len - 4) + '" r="2.8" fill="' + a.dark + '"/><circle cx="' + (cx + 21) + '" cy="' + (cy - ry - 18 - len - 4) + '" r="2.8" fill="' + a.dark + '"/>';
      }
      if (adult) s += crown(cx, cy - ry - 24);
    }
    s += '</g></svg>';
    return s;
  }

  function svg(animalId, xp) {
    var a = animal(animalId);
    var ph = phaseOf(a.id, xp || 0);
    if (ph.id === 'telur') return svgTelur(a, xp || 0);
    if (ph.id === 'ulat') return svgUlat(a);
    var stage = ph.id === 'bayi' ? 0 : (ph.id === 'remaja' ? 1 : 2);
    if (a.kind === 'land') return svgLand(a, stage);
    if (a.kind === 'bird') return svgBird(a, stage);
    if (a.kind === 'fish') return svgFish(a, stage);
    if (a.kind === 'crab') return svgCrab(a, stage);
    if (a.kind === 'snake') return svgSnake(a, stage);
    if (a.kind === 'frog') return svgLand(a, stage);
    if (a.kind === 'bug') return svgBug(a, stage);
    return svgLand(a, stage);
  }

  window.TD_PET = {
    ANIMALS: ANIMALS,
    GROUPS: GROUPS,
    THRESH: { bayi: T_BAYI, remaja: T_REMAJA, dewasa: T_DEWASA, daily: D },
    animal: animal,
    phasesFor: phasesFor,
    phaseOf: phaseOf,
    phaseIndex: phaseIndex,
    phaseInfo: phaseInfo,
    hint: function (phaseId) { return HINTS[phaseId] || HINTS.bayi; },
    svg: svg
  };
})();
