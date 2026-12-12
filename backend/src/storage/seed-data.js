'use strict';

var cryptoUtil = require('../utils/crypto');
var idiSeed = require('./idi-seed-data');
var extraSeed = require('./extra-seed-data');

function buildUsersSeed() {
  var now = new Date().toISOString();
  return [
    {
      id: 'usr_admin',
      username: 'admin',
      nama: 'Administrator Utama',
      role: 'ADMIN',
      password_hash: cryptoUtil.hashPassword('admin123'),
      token_version: 1,
      is_aktif: true,
      created_at: now,
    },
    {
      id: 'usr_panitia',
      username: 'panitia',
      nama: 'Tim Panitia Undangan',
      role: 'PANITIA',
      password_hash: cryptoUtil.hashPassword('panitia123'),
      token_version: 1,
      is_aktif: true,
      created_at: now,
    },
    {
      id: 'usr_pimpinan',
      username: 'pimpinan',
      nama: 'Pimpinan / Pengasuh',
      role: 'PIMPINAN',
      password_hash: cryptoUtil.hashPassword('pimpinan123'),
      token_version: 1,
      is_aktif: true,
      created_at: now,
    },
  ];
}

function buildGuestSeed() {
  var groups = [
    // TAB 1: SABTU PAGI — 3 GRUP UTAMA (masing-masing dikelompokkan per sub-bagian)
    { id: 'grp_bu', name: 'PP. BAHRUL ULUM', session: 'sabtu_pagi' },
    { id: 'grp_mui', name: 'MUI JAWA TIMUR', session: 'sabtu_pagi' },
    { id: 'grp_pwnu', name: 'PWNU JAWA TIMUR', session: 'sabtu_pagi' },
  ];

  // Format row: [id, name, group_id, subgroup, origin_note, status]
  var BANI_1 = 'Bani KH. Abdul Wahab Chasbullah';
  var BANI_2 = 'Bani KH. Abdul Hamid Chasbullah';
  var BANI_3 = 'Bani KH. Abdurrocim Chasbullah';
  var BANI_4 = 'Bani Nyai Hj. Fathimah & Dzurriyah Muda';

  var MUI_1 = 'Dewan Pertimbangan MUI Jatim';
  var MUI_2 = 'Dewan Pimpinan MUI Jatim';

  var NU_1 = 'Mustasyar PWNU Jatim';
  var NU_2 = 'Syuriyah PWNU Jatim';
  var NU_3 = "A'wan PWNU Jatim";
  var NU_4 = 'Tanfidziyah PWNU Jatim';

  var rawGuests = [
    // 1. PP. BAHRUL ULUM — BANI KH. ABDUL WAHAB CHASBULLAH (1–24)
    ['bu_01', 'Dr. KH. Moh Hasib Wahab / Nyai Hj. Siti Fathimah Hasib, M.M.', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_02', 'Dr. Hj. Fatin Fadhilah, M.Si. / H. Eko Henfrin Bin Nugroho', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_03', 'Ning Farah Fataty, SE. / Gus H. Fathoni Syaifuddin', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_04', "Ning Fahda Fathuna / Gus H. Atho'ilah Umar, Lc", 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_05', 'Ning Fahma Farihah, Amd. Farm. / Gus H. Mahfud Rohani', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_06', 'Nyai. Hj. Machfudloh Aly Ubaid', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_07', 'Gus H. Mujib Imabi / drg. Hj. Ulfah Mashfufah', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_08', 'Nyai. Hj. Hizbiyyah Wahab, M.A.', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_09', 'KH. Abd. Wahab Rochim, SE., M.M. / Hj. Atiq Fuaidah, S.Sos', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_10', 'Nyai. Hj. Mundjidah Wahab', 'grp_bu', BANI_1, 'Juga di SK: PWNU (Mustasyar)', 'Keluarga Inti'],
    ['bu_11', "KH. M. Shilahuddin Asy'ari, S.Ip. / Ning Ika Puji Rahayu", 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_12', 'Gus Taufiqi Fakhrudin Assilahi, M.M / Ning Shafa Hanum', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_13', "Ning Dewi Khoirotun Nisa'", 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_14', 'K. Aidil Musthofa, SE. / Hj. Ema Umiyyatul Chusna, S.T., M.Mpd.', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_15', 'K. Farid Al Farisi, SH. / Ning Hj. Lailatun Nimah, S.H.', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_16', 'Gus Mujtahidur Ridlo, S.Ag. / Ning Awin Tammah, S.Psi.', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_17', "Gus Mamba'udin Asy'ari, SE. / Ning Anifatul Ulyawati", 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_18', 'KH. Roqib Wahab / Nyai Hj. Nisful Laila, S.Pd.', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_19', 'Gus Muhammad Izzul Islam An-Najmi, S.Ag., M.Ag. - Ning Maslahatul Kaunaini A., S.Sos.', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_20', 'K. Iid Wahiduddin Najib / Ning Mustafida', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_21', 'Ning Aan Hasanah', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_22', "Prof. Dr. KH. Abd. Kholid Mas'ud, M.Ag. / Hj. Emi Tahmida, M.Ag.", 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_23', 'Ning Fina Faizah Kholid, Lc. / Ahmad Maulana Al-Barizi, Lc.', 'grp_bu', BANI_1, null, 'Keluarga Inti'],
    ['bu_24', "KH. Azam Choiruman Najib / Ning Nisa'ul Khoiriyah, M.Pd.I", 'grp_bu', BANI_1, null, 'Keluarga Inti'],

    // 1. PP. BAHRUL ULUM — BANI KH. ABDUL HAMID CHASBULLAH (25–45)
    ['bu_25', 'Nyai. Hj. Siti Fatekhah Irfan, S.Q.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_26', "Gus H. M. Tajuddin Malik, S.Pd.I., M.Ag. / Ning Qori' Aina", 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_27', 'Gus H. M. Nabrizt Aqda Irfan', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_28', 'KH. Afifuddin Sah, S.Kom. / Hj. Hafla Asfiya, M.Pd.I.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_29', 'K. M. Saifuddin Zuhri / Hj. Azizah, M.Pd.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_30', 'Prof. Dr. KH. Asrori Alfa, M.Ag. / Nyai Hj. Maslachatul Ammah, M.Pd.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_31', 'Dr. KH. Ainur Rofiq Al Amin, M.Ag. / Nyai Hj. Dr. Umi Chaidaroh, M.HI.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_32', 'KH. Abdurrozaq Sholeh / Nyai Hj. Nur Hamidah, S.Pd.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_33', "Nyai. Hj. Churun 'Ain Malik", 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_34', 'Drs. KH. Fadlulloh Malik, M.HI. / Hj. Ziyanah Walidah', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_35', 'Gus Mohammad Shofiyulloh Cokro Hadikusumo / Ning Dewi Hajar', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_36', 'Dr. KH. Moh. Fathulloh Malik, M.Pd.I. / Hj. Adatul Istiqomah, M.Pd.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_37', 'Muhammad Ulinnuha Cavabella Talathof - Ning Izza Ziyana Maula Shofi', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_38', 'Ning Aulia Alvi Laila Camali Camalica / H. Achmad Farouq Rifqi', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_39', 'KH. M. Imron Rosyadi Malik, S.Pd.I. / Hj. Elok Bashiroh Muzayyanah, S.Pd.I.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_40', 'K. M. Zainul Arifin Malik, S.Pd.I. / Ning Nadhiroh, M.Pd.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_41', "KH. M. Syifa' Malik, M.Pd.I. / Nyai Hj. Nofi Nur Laily, S.ST.", 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_42', 'KH. Abdul Latif Malik, Lc., M.Pd.I. / Hj. Ulya Qonita, S.H.I.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_43', 'KH. Abd. Wahab Yahya, S.Pd.I. / Ning Hj. Kuni Zulfa Inaya, S.Pd.I.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_44', 'KH. Achmad Amin Yahya / Ning Hj. Laila Agustina, S.H.I.', 'grp_bu', BANI_2, null, 'Keluarga Inti'],
    ['bu_45', 'Ning Siti Robiah Adawiyah / Gus Ahmad Saiful Ulum', 'grp_bu', BANI_2, null, 'Keluarga Inti'],

    // 1. PP. BAHRUL ULUM — BANI KH. ABDURROCIM CHASBULLAH (46–73)
    ['bu_46', 'Nyai. Hj. Muhtaroh Al Fatich', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_47', "Dr. KH. M. Muhyidin Zainul A, M.M / Nyai Hj. Nida'us Saadah", 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_48', 'Ning Lana Najma Fairuza, S.Pd.I. / Gus Adlan Ahmad Subhi', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_49', 'KH. AR. Jauharuddin, S.Hum., M.Pd. / Hj. Evi Fitriah, S.Pd.I', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_50', 'Gus H. Ach. Robert Haedar Balya, Lc. / Ning Dina Rohmatul Ummah', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_51', 'Drs. KH. Ach. Hasan, M.Pd.I. / Nyai Dra. Hj. Umdatul Choirot', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_52', 'Gus H. M. Imdad, S.Thi. / Ning Windi Wandana Al Madina, S.E.', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_53', 'Gus Akhmad Taqiyuddin Imam Mawardi, M.Hi. / Ning Novi Mega Sari', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_54', 'Nyai Faqihatul Fitriyah / Agus H. Habiburrohman (Alm)', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_55', 'Nyai. Hj. Zumrotus Sholichah, M.Pd.', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_56', "Ning Ni'mah Wafira, S.Psi. (Ning Vera) / Gus M. Iqbal Umar", 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_57', "Agus A. Izzul Widad Fahmi, S.Q., S.Ag., M.Pd. / Ning Nimas Sida Ayu Assa'adah, BSc (Hons)", 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_58', 'KH. Ach. Wahyudin AG, Lc. / Nyai Hj. Saadatul Athiyah, M.Pd.I', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_59', 'Agus H. M. Imad Syauqi, M.Pd.I. / Ning Reza Fitri Kamalia', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_60', 'Nyai. Hj. Nurfiatin Amanulloh', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_61', 'KH. M. Islah Noor, SH., M.Hum. / Nyai. Hj. Mundliatun Nachiyah', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_62', 'Gus Irwan Ahmad Akbar, M.A. / Ning Wahda Munsifah, S.H.', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_63', 'KH. M. Salman Al Fariesi, Lc., M.HI. / Hj. Nanik Zahiroh', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_64', 'Gus Abdulloh Muflih Rojabi / Ning Intan Arrahbini', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_65', 'Hj. Sunniyah Wibawati, S.Ag., ME.', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_66', 'KH. M. Sholachul Am Nb, SE. / dr. Hj. Rokhimah Riza, M.Boimed.', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_67', 'Dr. KH. M. Wafiyul Ahdi, SH., M.Pd.I. / Hj. Himmatul Aliyah, S.Farm.', 'grp_bu', BANI_3, 'Juga di SK: PWNU (Wkl. Sekretaris)', 'Keluarga Inti'],
    ['bu_68', 'Gus H. Abd. Hannan Majdy, S.Kom. / Ning Nadroh Jauharoh, S.Pd.', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_69', 'Agus H. M. Syafiq Syauqi, Lc. / Hj. Fifi Mufattahatul Inayati', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_70', 'Nyai. Hj. Aminatussurur, MA.', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_71', 'Gus Khumaidi Abdillah, ST. / Ning Elok Nur Rahmawati, S.Pd.I.', 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_72', "Gus Misbahul Ula / Ning Asiyah Lu'luil Husna, M.Pd.I.", 'grp_bu', BANI_3, null, 'Keluarga Inti'],
    ['bu_73', "Gus M. Mumtazul Azizi, S.Kom. / Ning Wi'datul Hasanah", 'grp_bu', BANI_3, null, 'Keluarga Inti'],

    // 1. PP. BAHRUL ULUM — BANI NYAI HJ. FATHIMAH & DZURIYYAH MUDA (74–90 + 100)
    ['bu_74', 'KH. M. Yahya Chusnan, S.Pd.I. / Nyai Hj. Umi Salamah', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_75', 'Gus Muhammad Bisri / Ning Bilqis Laili Rodliyah', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_76', 'KH. M. Idris Jamaluddin, S.Pd.I. / Nyai Hj. Muhimmatul Falasifah', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_77', 'Dr. KH. Abd. Kholiq Hasan, M.HI. / Nyai Hj. Bashirotul Hidayah, M.Pd.I', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_78', 'Gus Hasan Musthofa / Ning Dana Rahmataka', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_79', 'KH. M. Hasyim Yusuf / Nyai Hj. Lathifah Hidayati, S.Pd.I.', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_80', "Ning Khoirun Nisa' / Agus Moh. Rofi'an", 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_81', 'Nyai Hj. Ummu Salma Nashir', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_82', "Gus H. Abdulloh Rif'an Nashir, Lc. - Ning Lu'luatul Chizanah", 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_83', "Hj. Lum'atul Khoirot, Lc. / Gus M. Noval Al-Haidar", 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_84', "Gus H. M. Abdul Fattah Nashir - Ning Hj. Faiqotul Khosyi'ah", 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_85', 'Nyai. Hj. Ummu Hanifah', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_86', 'Gus H. M. Fathoni Zain, S.Pd.I. / Hj. Zakiyatul Mizkiyah', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_87', 'Gus H. M. Nuril Hida, Lc. / Ning Nafahatus Sahariah', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_88', 'Gus H. Ahmad Taqiyuddin Alawy, S.Pd.I. / Ning Anif Rachmatika', 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_89', "Gus H. M. Iqbal Firdaus, S.Pd.I. / Ning La'aliul Mahfudzoh", 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_90', "KH. Moh. Abdul Jabbar Hubbi / Hj. Ani Iffatun Nisa', S.Pd.I", 'grp_bu', BANI_4, null, 'Keluarga Inti'],
    ['bu_100', 'Gawagis dan Nawaning Dzuriyyah Muda PP. Bahrul Ulum', 'grp_bu', BANI_4, null, 'Keluarga Inti'],

    // 2. MUI JAWA TIMUR — DEWAN PERTIMBANGAN (22 ORANG)
    ['mui_dp_01', 'Dr. (H.C.) Dra. Hj. Khofifah Indar Parawansa, M.Si.', 'grp_mui', MUI_1, null, 'VIP'],
    ['mui_dp_02', 'Dr. H. Emil Elestianto Dardak, B.Bus., M.Sc.', 'grp_mui', MUI_1, "Juga di SK: PWNU (A'wan)", 'VIP'],
    ['mui_dp_03', 'dr. KH. Muhammad Haris, M.Kes.', 'grp_mui', MUI_1, null, 'VIP'],
    ['mui_dp_04', 'Dr. H. Abdul Aziz Wahab, M.Ag.', 'grp_mui', MUI_1, null, 'VIP'],
    ['mui_dp_05', 'H. Adhy Karyono, A.KS., M.AP.', 'grp_mui', MUI_1, null, 'VIP'],
    ['mui_dp_06', 'Dr. H. Akhmad Sruji Bahtiar, M.Pd.I.', 'grp_mui', MUI_1, "Juga di SK: PWNU (A'wan)", 'VIP'],
    ['mui_dp_07', 'K.H. Miftachul Akhyar', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Mustasyar)', 'VIP'],
    ['mui_dp_08', 'K.H. Anwar Manshur', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Rais Syuriyah)', 'VIP'],
    ['mui_dp_09', 'K.H. Moh. Hasan Mutawakkil Alallah, S.H., M.M.', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Wkl. Rais)', 'VIP'],
    ['mui_dp_10', 'K.H. Agoes Ali Masyhuri', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Wkl. Rais)', 'VIP'],
    ['mui_dp_11', 'K.H. Zuhri Zaini', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Mustasyar)', 'VIP'],
    ['mui_dp_12', 'K.H. Fuad Noerhasan', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Mustasyar)', 'VIP'],
    ['mui_dp_13', 'K.H. Ubaidillah Faqih', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Mustasyar)', 'VIP'],
    ['mui_dp_14', 'K.H. R. Ahmad Azaim Ibrahimy', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Wkl. Rais)', 'VIP'],
    ['mui_dp_15', 'K.H. Atho’illah Sholahuddin', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Mustasyar)', 'VIP'],
    ['mui_dp_16', 'K.H. Kikin A Hakim', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Ketua Tanfidziyah)', 'VIP'],
    ['mui_dp_17', 'Prof. Dr. dr. H. Sukadiono, M.M.', 'grp_mui', MUI_1, null, 'Reguler'],
    ['mui_dp_18', 'Prof. Dr. Ir. H. Mohammad Nuh, DEA', 'grp_mui', MUI_1, 'Juga di SK: PWNU (Mustasyar)', 'VIP'],
    ['mui_dp_19', 'K.H. Abdurrahman Navis, Lc., M.HI.', 'grp_mui', MUI_1, null, 'Reguler'],
    ['mui_dp_20', 'K.H. Ahmad Hisyam Syafaat', 'grp_mui', MUI_1, null, 'Reguler'],
    ['mui_dp_21', 'K.H. Syafiuddin Abd. Wahid', 'grp_mui', MUI_1, "Juga di SK: PWNU (A'wan)", 'Reguler'],
    ['mui_dp_22', 'Ir. H. Tamhid Masyhudi', 'grp_mui', MUI_1, null, 'Reguler'],

    // 2. MUI JAWA TIMUR — DEWAN PIMPINAN (43 ORANG)
    ['mui_pm_01', 'Prof. Dr. K.H. Abd. Halim Soebahar, M.A.', 'grp_mui', MUI_2, null, 'VIP'],
    ['mui_pm_02', 'Prof. Akh. Muzakki, M.Ag., Grad Dip SEA., M.Phil., Ph.D.', 'grp_mui', MUI_2, 'Juga di SK: PWNU (Wkl. Ketua)', 'VIP'],
    ['mui_pm_03', 'Dr. K.H. Abdullah Syamsul Arifin, M.H.I.', 'grp_mui', MUI_2, null, 'VIP'],
    ['mui_pm_04', 'Prof. Dr. K.H. Thohir Luth, M.A.', 'grp_mui', MUI_2, null, 'VIP'],
    ['mui_pm_05', 'K.H. Ma’ruf Khozin', 'grp_mui', MUI_2, null, 'VIP'],
    ['mui_pm_06', 'Dr. K.H. Romadlon Chotib, M.Ag.', 'grp_mui', MUI_2, 'Juga di SK: PWNU (Wkl. Rais)', 'VIP'],
    ['mui_pm_07', 'Dr. K.H. Ahsanul Haq, M.Pd.I.', 'grp_mui', MUI_2, 'Juga di SK: PWNU (Katib)', 'VIP'],
    ['mui_pm_08', 'Prof. Dr. Hj. Muslihati, S.Ag., M.Pd.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_09', 'Dr. K.H. M. Sudjak, M.Ag.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_10', 'Dr. H. Syamsuddin, M.Ag.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_11', 'Dra. Nyai Hj. Masruroh Wahid, M.Si.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_12', 'Drs. K.H. M. Jazuli Nur, Lc.', 'grp_mui', MUI_2, 'Juga di SK: PWNU (Wkl. Rais)', 'Reguler'],
    ['mui_pm_13', 'Dr. K.H. Akhmad Jazuli, S.H., M.Si.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_14', 'H. Ainul Yaqin, S.Si., M.Si., Apt.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_15', 'Dr. Ir. H. Jumadi, M.MT.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_16', 'Prof. Dr. H. Suparto Wijoyo, S.H., M.Hum., CSSL', 'grp_mui', MUI_2, 'Juga di SK: PWNU (Wkl. Ketua)', 'Reguler'],
    ['mui_pm_17', 'Dr. K.H. Noor Shodiq Askandar, S.E., M.M.', 'grp_mui', MUI_2, 'Juga di SK: PWNU (Wkl. Ketua)', 'Reguler'],
    ['mui_pm_18', 'dr. H. Hidayatullah, Sp.N.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_19', 'Prof. Dr. H. Achmad Muhibin Zuhri, M.Ag.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_20', 'Dr. H. Misbahul Munir, S.H., M.Ag.', 'grp_mui', MUI_2, 'Juga di SK: PWNU (Wkl. Katib)', 'Reguler'],
    ['mui_pm_21', 'Dr. H.M. Hasan Ubaidillah, S.H.I., M.Si.', 'grp_mui', MUI_2, null, 'VIP'],
    ['mui_pm_22', 'Prof. Dr. H. Ahmad Taufiq, S.Pd., M.Si.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_23', 'Dra. Hj. Faridatul Hanum, M.Kom.I.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_24', 'Dr. Lia Istifhama, M.E.I.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_25', 'Imam Hidayat, S.Sos., M.Si.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_26', 'Dr. H. Abd. Haris, M.Pd.I., M.H.I.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_27', 'Dr. H. Nur Fauzi, S.Hum., M.Pd.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_28', 'Dr. H. Ahmad Hakim Jayli, S.T., M.Si.', 'grp_mui', MUI_2, 'Juga di SK: PWNU (Wkl. Ketua)', 'Reguler'],
    ['mui_pm_29', 'Dr. Dian Berkah, S.H.I., M.H.I.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_30', 'Dr. H. Holis, S.H.I., M.H.I.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_31', 'Dr. H. Helmi Muhammad, S.E., M.M.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_32', 'H. Muchammad Iqbal Qurusy, S.Pt., M.M.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_33', 'Dr. dr. H. M. Zulfikar As’ad, M.M.R.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_34', 'H. Irfan Jauhari, S.H.I., M.SEI.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_35', 'H. Rasidi, S.E.', 'grp_mui', MUI_2, 'Juga di SK: PWNU (Wkl. Bendahara)', 'VIP'],
    ['mui_pm_36', 'Dr. H. Lardi, S.H., M.H.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_37', 'Drs. H. Abd. Mujib Hasyim, M.Pd.I.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_38', 'Dr. H. Achmad Fauzi Wongsojudo, S.H., M.H.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_39', 'H. Abdullah Nurawi', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_40', 'H. Mohammad Romli Wahyudhy, S.H.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_41', 'Dr. Agung Subagyo, S.STP., M.Si.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_42', 'Hadi Mulyo Utomo, S.H., M.H.', 'grp_mui', MUI_2, null, 'Reguler'],
    ['mui_pm_43', 'M. Zainuddin Alanshori, M.HI., M.Pd.', 'grp_mui', MUI_2, null, 'Reguler'],

    // 3. PWNU JAWA TIMUR — MUSTASYAR (25 lengkap sesuai SK PDF)
    ['nu_mus_01', 'KH. Nurul Huda Jazuli', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_02', 'KH. Miftachul Akhyar', 'grp_pwnu', NU_1, 'Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_mus_03', 'KH. Anwar Iskandar', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_04', 'KH. Ubaidillah Faqih', 'grp_pwnu', NU_1, 'Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_mus_05', 'KH. Mudatstsir Badruddin', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_06', 'KH. Fuad Nur Hasan', 'grp_pwnu', NU_1, 'Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_mus_07', 'KH. Zuhri Zaini', 'grp_pwnu', NU_1, 'Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_mus_08', 'KH. Abdul Ghofur', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_09', 'KH. Idris Hamid', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_10', "RKH. Cholil As'ad Syamsul Arifin", 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_11', 'KH. Abdullah Kafabihi Mahrus', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_12', 'KH. Muhammad Faishol Anwar', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_13', 'Prof. Dr. KH. Muhammad Nuh, DEA.', 'grp_pwnu', NU_1, 'Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_mus_14', 'KH. Mas Mansur Tholhah AS.', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_15', 'KH. Chusain Ilyas', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_16', 'KH. Masduqi Abdurrahman Al-Hafidz', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_17', 'KH. Cholil Dahlan', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_18', 'Prof. Dr. KH. M. Ridwan Nasir, M.A.', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_19', 'KH. Irfan Yusuf Hasyim', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_20', "KH. Abdus Sami' Hasyim", 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_21', 'Nyai Hj. Mundjidah Wahab', 'grp_pwnu', NU_1, 'Juga di Keluarga: PP. Bahrul Ulum', 'VIP'],
    ['nu_mus_22', 'Nyai Hj. Mutammimah Hasyim Muzadi', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_23', 'KH. Hammad Al-Alim Dimyathi At-Turmusi', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_24', 'KH. Abdul Muqsith Idris', 'grp_pwnu', NU_1, null, 'VIP'],
    ['nu_mus_25', 'KH. Athoillah Sholahuddin Anwar', 'grp_pwnu', NU_1, 'Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],

    // 3. PWNU JAWA TIMUR — SYURIYAH (28 lengkap sesuai SK PDF)
    ['nu_syr_01', 'KH. Anwar Manshur', 'grp_pwnu', NU_2, 'Rais Syuriyah · Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_syr_02', 'KH. Abd Matin Djawahir', 'grp_pwnu', NU_2, null, 'VIP'],
    ['nu_syr_03', 'KH. Moh Hasan Mutawakkil Alallah, SH., MM.', 'grp_pwnu', NU_2, 'Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_syr_04', 'KH. Agoes Ali Masyhuri', 'grp_pwnu', NU_2, 'Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_syr_05', 'KH. Abdul Adzim Kholili', 'grp_pwnu', NU_2, null, 'VIP'],
    ['nu_syr_06', 'Prof. Dr. KH. Ali Maschan Moesa, M.Si.', 'grp_pwnu', NU_2, null, 'VIP'],
    ['nu_syr_07', 'KH. Hadi Muhammad Mahfudz', 'grp_pwnu', NU_2, null, 'VIP'],
    ['nu_syr_08', 'KH. Ahmad Azaim Ibrahimy Dhofir, M.HI.', 'grp_pwnu', NU_2, 'Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_syr_09', 'Drs. KH. A Jazuli Nur, Lc.', 'grp_pwnu', NU_2, 'Juga di SK: MUI (Dewan Pimpinan)', 'VIP'],
    ['nu_syr_10', 'KH. Husnan Dimyati', 'grp_pwnu', NU_2, null, 'VIP'],
    ['nu_syr_11', 'KH. Mustaqim Basyari', 'grp_pwnu', NU_2, null, 'VIP'],
    ['nu_syr_12', 'Dr. KH. Romadlon Chotib, M.H.', 'grp_pwnu', NU_2, 'Juga di SK: MUI (Dewan Pimpinan)', 'VIP'],
    ['nu_syr_13', 'Habib Achmad Edrus Al-Habsyi', 'grp_pwnu', NU_2, null, 'VIP'],
    ['nu_syr_14', 'KH. Ahmad Khoir Zad Maddah', 'grp_pwnu', NU_2, null, 'VIP'],
    ['nu_syr_15', 'Drs. H. Ahsanul Haq, M.Pd.I.', 'grp_pwnu', NU_2, 'Katib · Juga di SK: MUI (Dewan Pimpinan)', 'VIP'],
    ['nu_syr_16', 'KH. Mughits Al-Iroqi', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_17', 'KH. Mas Cholil Nawawi', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_18', 'Dr. Abdullah Sodiq, M.Pd', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_19', 'KH. Sholeh Hayat, SH.', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_20', 'KH. Mohammad Shofiyulloh', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_21', 'Dr. Misbahul Munir, S.H., M.Ag.', 'grp_pwnu', NU_2, 'Juga di SK: MUI (Dewan Pimpinan)', 'Reguler'],
    ['nu_syr_22', 'KH. Mohamad Yahya Badrus Sholeh, S.H.', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_23', 'KH. M Adibussholeh Anwar', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_24', 'KH. Iffatul Lathoif Zainuddin', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_25', 'KH. Ahmad Faris Idrisa, S.E.', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_26', 'KH. Ishari Shofwan, M.Pd.I.', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_27', 'Dr. H. Ilhamullah Sumarkan, M.Ag.', 'grp_pwnu', NU_2, null, 'Reguler'],
    ['nu_syr_28', 'KH. Muadz Harist Dimyathi', 'grp_pwnu', NU_2, null, 'Reguler'],

    // 3. PWNU JAWA TIMUR — A'WAN (35 lengkap sesuai SK PDF)
    ['nu_awn_01', 'KH. Muzakky Syah', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_02', 'KH. Abdul Muchid Murtadlo', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_03', 'KH. Syafiuddin Abdul Wahid', 'grp_pwnu', NU_3, 'Juga di SK: MUI (Dewan Pertimbangan)', 'Reguler'],
    ['nu_awn_04', "KH. Zidni Ilman Nafi'a", 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_05', 'KH. Fahruddin Aschal', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_06', 'KH. Maimun Syafii', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_07', 'Prof. Dr. H. Abdul Halim Iskandar, M.Pd.', 'grp_pwnu', NU_3, null, 'VIP'],
    ['nu_awn_08', 'H. Emil Elestianto Dardak, B.Bus., M.Sc., Ph.D.', 'grp_pwnu', NU_3, 'Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_awn_09', 'H. Muhammad Sarmuji, S.E., M.Si.', 'grp_pwnu', NU_3, null, 'VIP'],
    ['nu_awn_10', 'Hj. Lita Machfud Arifin', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_11', 'Dr. H. Akhmad Sruji Bahtiar, M.Pd.I.', 'grp_pwnu', NU_3, 'Juga di SK: MUI (Dewan Pertimbangan)', 'Reguler'],
    ['nu_awn_12', 'KH. Fuad Anwar', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_13', 'Prof. Dr. H. M Zainuddin, M.A.', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_14', 'Prof. Dr. H. Hefni, M.Ag.', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_15', 'Prof. Dr. H. Nurhasan, M.Kes.', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_16', 'Prof. Widodo, S.Si., M.Si., Ph.D.', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_17', 'Prof. Dr. Abdul Aziz, M.Ag.', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_18', 'KH. Ach Fadlail, MH.', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_19', 'Prof. Dr. M. Hadi Subhan', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_20', 'Prof. Dr. H. Abdul Kholid', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_21', "Prof. Dr. H. Mas'ud Said, M.Si.", 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_22', 'KH. Abdul Malik, M.Fil.I.', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_23', 'KH. Muhammad Ismail Al-Ascholy', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_24', 'Dr. KH. Isyroqunnajah', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_25', 'KH. A. Panji Taufiq', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_26', 'Dr. H. A. Muhyiddin Khotib', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_27', 'KH. Masduqi Thoha', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_28', 'KH. Ahmad Damanhuri', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_29', 'KH. Sutrisno, S.HI., M.M.', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_30', 'H. Nur Hidayat', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_31', 'H. Saiful Munir, SH., M.Kn.', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_32', "Drs. H. Imam Ma'ruf", 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_33', 'Dr. H. Abdul Wadud Nafis, Lc., M.E.I.', 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_34', "Dr. H. Ma'ruf Syah, M.H.", 'grp_pwnu', NU_3, null, 'Reguler'],
    ['nu_awn_35', 'Drs. H. Abdul Mujib Syadzili, M.Si.', 'grp_pwnu', NU_3, null, 'Reguler'],

    // 3. PWNU JAWA TIMUR — TANFIDZIYAH (33 lengkap sesuai SK PDF)
    ['nu_tan_01', 'KH. Kikin A Hakim', 'grp_pwnu', NU_4, 'Ketua Tanfidziyah · Juga di SK: MUI (Dewan Pertimbangan)', 'VIP'],
    ['nu_tan_02', 'KH. Muh Balya Firjaun Barlaman', 'grp_pwnu', NU_4, null, 'VIP'],
    ['nu_tan_03', 'Prof. Akh Muzakki, M.Ag., Grad Dip SEA., M.Phil., Ph.D.', 'grp_pwnu', NU_4, 'Juga di SK: MUI (Dewan Pimpinan)', 'VIP'],
    ['nu_tan_04', 'KH. Abdul Hamid Wahid, M.Ag.', 'grp_pwnu', NU_4, null, 'VIP'],
    ['nu_tan_05', 'Drs. H. Taufiq Djalil, M.M.', 'grp_pwnu', NU_4, null, 'VIP'],
    ['nu_tan_06', 'Dr. H. Noor Shodiq Askandar, SE., M.M.', 'grp_pwnu', NU_4, 'Juga di SK: MUI (Dewan Pimpinan)', 'VIP'],
    ['nu_tan_07', 'KH. Taufik, M.Pd.I.', 'grp_pwnu', NU_4, null, 'VIP'],
    ['nu_tan_08', 'Dr. dr. Muhammad S. Niam, M.Kes., Sp.B, Subsp.BD(K)', 'grp_pwnu', NU_4, null, 'VIP'],
    ['nu_tan_09', 'H. Ahmad Hakim Jayli, M.Si.', 'grp_pwnu', NU_4, 'Juga di SK: MUI (Dewan Pimpinan)', 'VIP'],
    ['nu_tan_10', 'Prof. Dr. H. Kacung Marijan, Ph.D.', 'grp_pwnu', NU_4, null, 'VIP'],
    ['nu_tan_11', 'Prof. Dr. H. Maskuri Bakri, M.Si.', 'grp_pwnu', NU_4, null, 'VIP'],
    ['nu_tan_12', 'Prof. Dr. H. Suparto Wijoyo, S.H., M.Hum., CSSL.', 'grp_pwnu', NU_4, 'Juga di SK: MUI (Dewan Pimpinan)', 'VIP'],
    ['nu_tan_13', 'Dr. H. Mustain, M.Ag.', 'grp_pwnu', NU_4, null, 'VIP'],
    ['nu_tan_14', 'Ir. H. Muhammad Faqih, MSA., Ph.D.', 'grp_pwnu', NU_4, null, 'VIP'],
    ['nu_tan_15', 'Dr. KH. M Wafiyul Ahdi, M.Pd.I.', 'grp_pwnu', NU_4, 'Juga di Keluarga: PP. Bahrul Ulum', 'VIP'],
    ['nu_tan_16', 'Prof. Dr. H. Babun Suharto, S.E., M.M.', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_17', 'Haikal Atiq Zamzami, S.Pd.I.', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_18', 'H. Ahmad Fahruddin, S.Si.', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_19', 'Drs. H. Fatchul Aziz, M.A.', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_20', 'Prof. Dr. HM Noor Harisudin, S.Ag., SH, M.Fil.I, CLA, CWC.', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_21', 'dr. R. Hardadi Airlangga, Sp.PD., CMC., CCD.', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_22', "H. Edy M Ya'qub", 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_23', 'Dr. H. M Idham Kholid, S.H., M.H.', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_24', 'Dr. H. Alfian Futuhul Hadi', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_25', 'Dr. Ir. Muhammad Koderi, S.T., M.T.', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_26', 'Dr. H. Moh Nurul Huda', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_27', 'H. Muhammad Taufik, S.E.', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_28', 'H. Yoke Candra Katon, S.T., M.M., CPM.', 'grp_pwnu', NU_4, null, 'VIP'],
    ['nu_tan_29', 'Ir. H. Yahya Taufik Alhabsyi', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_30', 'Fauzi Priambodo, M.Medkom', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_31', 'H. Rasidi, M.IQ', 'grp_pwnu', NU_4, 'Juga di SK: MUI (Dewan Pimpinan)', 'Reguler'],
    ['nu_tan_32', 'H. Yusuf Adnan, S.Kom., M.M., MBA.', 'grp_pwnu', NU_4, null, 'Reguler'],
    ['nu_tan_33', 'KH. Romo Ahmad Suroso', 'grp_pwnu', NU_4, null, 'Reguler'],
  ];

  var officialJabatanMap = {
    mui_dp_01: 'Ketua Dewan Pertimbangan',
    mui_dp_02: 'Wakil Ketua Dewan Pertimbangan',
    mui_dp_03: 'Wakil Ketua Dewan Pertimbangan',
    mui_dp_04: 'Sekretaris Dewan Pertimbangan',
    mui_dp_05: 'Wakil Sekretaris Dewan Pertimbangan',
    mui_dp_06: 'Wakil Sekretaris Dewan Pertimbangan',
    mui_pm_01: 'Ketua Umum',
    mui_pm_02: 'Wakil Ketua Umum Bid. Pendidikan & Pengembangan SDM',
    mui_pm_03: 'Wakil Ketua Umum Bid. Agama & Sosial Budaya',
    mui_pm_04: 'Wakil Ketua Umum Bid. Ekonomi & Industri Halal',
    mui_pm_05: 'Ketua Bidang Fatwa',
    mui_pm_06: 'Ketua Bidang Halal',
    mui_pm_07: 'Ketua Bidang Dakwah',
    mui_pm_08: 'Ketua Bidang Pendidikan',
    mui_pm_09: 'Ketua Bidang Hubungan Ulama-Umara',
    mui_pm_10: 'Ketua Bidang Pengkajian',
    mui_pm_11: 'Ketua Bidang Pemberdayaan Perempuan',
    mui_pm_12: 'Ketua Bidang Pesantren',
    mui_pm_13: 'Ketua Bidang Ukhuwah & Kerukunan Umat Beragama',
    mui_pm_14: 'Ketua Bidang Penanggulangan Bencana',
    mui_pm_15: 'Ketua Bidang Ekonomi & Bisnis Syariah',
    mui_pm_16: 'Ketua Bidang Hukum & Kerjasama',
    mui_pm_17: 'Ketua Bidang Filantropi',
    mui_pm_18: 'Ketua Bidang Kesehatan',
    mui_pm_19: 'Ketua Bidang Sosial Budaya',
    mui_pm_20: 'Ketua Bidang Infokom',
    mui_pm_21: 'Sekretaris Umum',
    mui_pm_22: 'Sekretaris Bidang Pendidikan & Pesantren',
    mui_pm_23: 'Sekretaris Bidang Pemberdayaan Perempuan',
    mui_pm_24: 'Sekretaris Bidang Ukhuwah',
    mui_pm_25: 'Sekretaris Bidang Hubungan Ulama-Umara',
    mui_pm_26: 'Sekretaris Bidang Hukum & Kerjasama',
    mui_pm_27: 'Sekretaris Bidang Fatwa & Halal',
    mui_pm_28: 'Sekretaris Bidang Infokom',
    mui_pm_29: 'Sekretaris Bidang Ekonomi & Bisnis Syariah',
    mui_pm_30: 'Sekretaris Bidang Pengkajian & Dakwah',
    mui_pm_31: 'Sekretaris Bidang Penanggulangan Bencana',
    mui_pm_32: 'Sekretaris Bidang Sosial Budaya',
    mui_pm_33: 'Sekretaris Bidang Kesehatan',
    mui_pm_34: 'Sekretaris Bidang Filantropi',
    mui_pm_35: 'Bendahara Umum',
  };

  function resolveOfficialJabatan(id) {
    if (officialJabatanMap[id]) return officialJabatanMap[id];
    var m;
    if ((m = /^mui_dp_(\d+)$/.exec(id))) {
      var n = parseInt(m[1], 10);
      if (n >= 7 && n <= 22) return 'Anggota Dewan Pertimbangan';
    }
    if ((m = /^mui_pm_(\d+)$/.exec(id))) {
      var nPm = parseInt(m[1], 10);
      if (nPm >= 36 && nPm <= 43) return 'Bendahara';
    }
    if (/^nu_mus_\d+$/.test(id)) return 'Mustasyar';
    if ((m = /^nu_syr_(\d+)$/.exec(id))) {
      var nSyr = parseInt(m[1], 10);
      if (nSyr === 1) return 'Rais Syuriyah';
      if (nSyr >= 2 && nSyr <= 14) return 'Wakil Rais Syuriyah';
      if (nSyr === 15) return 'Katib Syuriyah';
      if (nSyr >= 16 && nSyr <= 28) return 'Wakil Katib Syuriyah';
    }
    if (/^nu_awn_\d+$/.test(id)) return "A'wan";
    if ((m = /^nu_tan_(\d+)$/.exec(id))) {
      var nTan = parseInt(m[1], 10);
      if (nTan === 1) return 'Ketua Tanfidziyah';
      if (nTan >= 2 && nTan <= 13) return 'Wakil Ketua Tanfidziyah';
      if (nTan === 14) return 'Sekretaris Tanfidziyah';
      if (nTan >= 15 && nTan <= 27) return 'Wakil Sekretaris Tanfidziyah';
      if (nTan === 28) return 'Bendahara Tanfidziyah';
      if (nTan >= 29 && nTan <= 33) return 'Wakil Bendahara Tanfidziyah';
    }
    return '';
  }

  var guests = rawGuests.map(function (row) {
    return {
      id: row[0],
      name: row[1],
      group_id: row[2],
      subgroup: row[3],
      origin_note: row[4],
      status: row[5],
      jabatan: row[6] || resolveOfficialJabatan(row[0]) || '',
      kota: row[7] || '',
    };
  });

  var allGroups = groups.concat(idiSeed.buildIdiGroups(), extraSeed.buildExtraGroups());
  var allGuests = guests.concat(idiSeed.buildIdiGuests(), extraSeed.buildExtraGuests());

  return { groups: allGroups, guests: allGuests };
}

module.exports = {
  buildUsersSeed: buildUsersSeed,
  buildGuestSeed: buildGuestSeed,
};
