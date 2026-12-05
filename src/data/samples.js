// عدّل العينات هنا: أضف عنصرًا جديدًا إلى المصفوفة لإضافة عينة جديدة في لعبة "المحقق".
// filtration: هل ينفع الترشيح لفصل هذه العينة؟ (true / false)
// method: الطريقة المناسبة عند كون الإجابة "لا" (أو null عندما ينفع الترشيح).

export const methodOptions = [
  'التبخير',
  'التقطير',
  'الاستشراب (الكروماتوغرافيا)',
  'المغناطيس',
]

export const samples = [
  {
    id: 1,
    name: 'ماء + رمل',
    description: 'رمل غير ذائب في الماء.',
    filtration: true,
    method: null,
  },
  {
    id: 2,
    name: 'عصير فاكهة فيه لب',
    description: 'عصير فيه قطع لب.',
    filtration: true,
    method: null,
  },
  {
    id: 3,
    name: 'ماء بحر',
    description: 'ملح ذائب في الماء.',
    filtration: false,
    method: 'التبخير',
  },
  {
    id: 4,
    name: 'حبر',
    description: 'صبغة ذائبة تمامًا في الماء.',
    filtration: false,
    method: 'الاستشراب (الكروماتوغرافيا)',
  },
  {
    id: 5,
    name: 'ماء + ملح + رمل',
    description: 'رمل وملح ذائب في الماء.',
    filtration: false,
    method: 'التبخير',
  },
]
