'use strict';
/* Warsh recitations published by mp3quran.net (tariq al-Azraq, the way this mushaf follows). t = verse timings exist. */
const RECITERS = (() => {
  const all = Array.from({ length: 114 }, (_, i) => i + 1), but = (...x) => all.filter((n) => !x.includes(n)), R = (id, en, ar, dir, list = all, t = true) => ({ id, en, ar, url: `https://cdn.mp3quran.net/audio/${dir}/`, list, t });
  return [
    R(16, 'Laayoun El Kouchi', 'العيون الكوشي', 'laayoun-kouchi/r1'), R(80, 'Omar Al Kazabri', 'عمر القزابري', 'omar-kazabri/r1'), R(120, 'Mahmoud Khalil Al-Husary', 'محمود خليل الحصري', 'mahmoud-husary/r3'), R(52, 'Abdulbasit Abdulsamad', 'عبد الباسط عبد الصمد', 'abdulbasit-abdulsamad/r2'),
    R(317, 'Hicham Lharraz', 'هشام الهراز', 'hicham-lharraz/r1', but(33)), R(14, 'Yassin Al Jazairi', 'ياسين الجزائري', 'yassen-jazairi/r1'), R(27, 'Rachid Belalia', 'رشيد بلعالية', 'rachid-belalia/r1'), R(134, 'Mohammad Saayed', 'محمد سايد', 'muhammad-saayed/r1'), R(301, 'Ahmad Deeban', 'أحمد ديبان', 'ahmad-deeban/r7'), R(104, 'Mohammed El Iraoui', 'محمد الإيراوي', 'muhammad-iraoui/r1', but(5, 6, 41)),
    R(264, 'Younes Souilass', 'يونس اسويلص', 'younes-souilass/r1', [1, 2, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 45, 46, 47, 48, 50, 51, 52, 53, 54, 56, 57, 67, 71, 73, 76, 77, 78, 79, 80, 81, 82, 86, 89, 90, 91, 93, 95, 97, 112]),
    R(26, 'Rachid Ifrad', 'رشيد إفراد', 'rachid-ifrad/r1', [1, 12, 13, 14, 18, 20, 22, 23, 25, 26, 27, 28, 29, 30, 31, 33, 35, 36, 37, 38, 39, 40, 41, 42, 43, 46, 47, 48, 49, 67, 68, 69, 70, 71, 74, 75, 79, 82, 86, 87, 88, 89, 93, 94, 104, 109, 112]),
    R(319, 'Abdelaziz Sheim', 'عبد العزيز سحيم', 'abdelaziz-sheim/r1', [1, 18, 19, 31, 49, 50, 51, 55, 56, 66, 67, 72, 75, 87, 89, 112]),
    R(10920, 'Abdelmoujib Benkirane', 'عبد المجيب بنكيران', 'abdelmoujib-benkirane/r1', all, false), R(10926, 'Mustapha Gharbi', 'مصطفى غربي', 'mustapha-gharbi/r1', all, false),
  ];
})();
