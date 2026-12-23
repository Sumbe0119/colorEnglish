// ЭЕШ 2026 · Хувилбар А · Section 3 — Communication (34–38)
import { abc } from '@/lib/esh/build';
import type { EshSection } from '@/lib/esh/types';

export const COMMUNICATION: EshSection = {
  id: 's3',
  part: 1,
  label: 'Section 3 · Communication',
  labelMn: 'Харилцаа',
  tasks: [
    {
      id: 's3-t1',
      title: 'Task 1. Read the conversations and choose the most appropriate answers.',
      titleMn: 'Яриаг уншаад хамгийн тохирох хариултыг сонго',
      points: '3×2 = 6 оноо',
      questions: [
        {
          id: 'q34',
          label: '34',
          prompt:
            "Situation: Your car's broken down. A tow truck has come to take your car to the mechanic's garage. You say to the driver:\nWhat the most polite request?",
          options: abc(
            'I want to get my car repaired!',
            "I'm willing to ride with you to the garage.",
            'Would you like to give me a ride to the garage?',
            'Give me a ride to the garage!',
            'Could you give me a ride to the garage?',
          ),
          answer: 'E',
          topic: 'Эелдэг хүсэлт (polite requests)',
          translation: 'Таны машин эвдэрчээ. Чирэх машин ирж засварын газар руу аваачих гэж байна. Жолоочид юу гэж хэлэх вэ?',
          why: '«Could you …?» нь хүсэлт гаргах хамгийн түгээмэл, эелдэг бүтэц. Жолоочоос засварын газар хүртэл хамт явахыг гуйж байна.',
          others: 'A, D — анхаарлын тэмдэгтэй тушаал, шаардлага тул эелдэг биш. B — өөрийн бэлэн байдлаа илэрхийлсэн, хүсэлт биш. C — «Would you like to…?» нь санал болгоход хэрэглэгддэг. «Та надад хүргэж өгөх дуртай юу?» гэдэг нь хүсэлтэд хачин сонсогдоно.',
          tip: 'Эелдэг хүсэлт: Could you…? / Would you mind + V-ing? / Can you…?',
        },
        {
          id: 'q35',
          label: '35',
          prompt:
            "Maria: I hear Jeff's got some money troubles.\nWalter: I know. He's going to have to change his ways.\nMaria: It's surprising, what with his great job and all.\nWalter: It doesn't matter, if you spend more than you make…\nWhat does Walter mean about Jeff?",
          options: abc(
            "He knows how to change Jeff's way of life.",
            'He puts Jeff down.',
            "He is appreciating Jeff's promotion.",
            "He's criticizing Jeff's way of spending money.",
            "He thinks a high position doesn't matter to earn money.",
          ),
          answer: 'D',
          topic: 'Далд утгыг ойлгох',
          translation:
            'Мария: Жефф мөнгөний асуудалтай болсон гэсэн. Уолтер: Мэдэж байна. Тэр зуршлаа өөрчлөх хэрэгтэй болно. Мария: Тийм сайн ажилтай хүн шүү дээ, гайхмаар юм. Уолтер: Олсноосоо их үрвэл ямар ч ажил хамаагүй…',
          why: 'Уолтер «хэчнээн сайн ажилтай байсан ч олсноосоо их зарцуулбал мөнгөний асуудалд орно» гэж байна. Өөрөөр хэлбэл Жеффийн мөнгө зарцуулах зуршлыг шүүмжилж байна.',
          others: 'A — Жефф өөрөө зуршлаа өөрчлөх ёстой гэсэн, Уолтер яаж өөрчлөхийг мэднэ гэсэнгүй. B — put down = басамжлах, доромжлох. Энэ нь хэт хүчтэй. C — албан тушаал дэвшсэн тухай яриагүй. E — Уолтер орлогын тухай биш, зарлагын тухай ярьж байна.',
        },
        {
          id: 'q36',
          label: '36',
          prompt:
            "Woman: Tom, Karen's invited everyone round to her place after work. You coming?\nMan: I said I'd meet Mark later for a coffee and a chat.\nWoman: You could bring him along, too.\nMan: OK. I'll ask him.\nWhat will Tom probably do?",
          options: abc(
            "Tom and Mark might go to Karen's house.",
            "Tom and Mark definitely won't be going for coffee.",
            "Tom can't meet Mark at Karen's house after all.",
            "Tom will meet Mark at Karen's house.",
            "Tom will ask Mark to come for a coffee at Karen's house.",
          ),
          answer: 'A',
          topic: 'Магадлалыг ялгах (might / will / definitely)',
          translation:
            'Эмэгтэй: Том, Карен ажлын дараа бүгдийг гэртээ урьсан. Чи ирэх үү? Эрэгтэй: Би Марктай уулзаж кофе уух гэж амласан. Эмэгтэй: Түүнийг бас дагуулаад ир л дээ. Эрэгтэй: За, түүнээсээ асууя.',
          why: 'Том «I\'ll ask him» гэжээ. Марк зөвшөөрвөл хоёулаа Каренийд очно, эс зөвшөөрвөл тодорхойгүй. Тиймээс «might» (магадгүй) гэсэн A хамгийн оновчтой.',
          others: 'B — «definitely» хэтэрхий итгэлтэй. Кофе уух нь цуцлагдаагүй. C — эсрэг утга. D — «will meet» хэтэрхий тодорхой. Марк хараахан зөвшөөрөөгүй. E — Каренийд кофе уух тухай яриагүй.',
          tip: 'Ийм асуултад хэт итгэлтэй (definitely, will) хувилбарыг болгоомжтой үз. Ярианд тодорхой шийдвэр гараагүй бол might/may зөв байх магадлалтай.',
        },
      ],
    },
    {
      id: 's3-t2',
      title: 'Task 2. Read the conversations and choose the most appropriate responses.',
      titleMn: 'Яриаг уншаад хамгийн тохирох хариултыг сонго',
      points: '2×2 = 4 оноо',
      questions: [
        {
          id: 'q37',
          label: '37',
          prompt:
            "Maria: Did you meet the police about robbery?\nWalter: Yes, they asked me to describe the suspect but my mind went blank.\nMaria: Oh, no! Didn't you get a good look at the guy?\nWalter: I did, but I guess I was panicky. Maybe it'll come to me later.\nWhat does Walter imply saying “my mind went blank”?",
          options: abc(
            "He didn't care who the suspect was.",
            "He didn't recognize the suspect.",
            'He completely forgot what the robber looked like.',
            'He was completely excited when he met the police.',
            'He will come to the police later.',
          ),
          answer: 'C',
          topic: 'Хэвшмэл хэллэг: my mind went blank',
          translation:
            'Мария: Дээрмийн хэргээр цагдаатай уулзсан уу? Уолтер: Тийм, сэжигтнийг дүрсэлж өгөөч гэсэн чинь толгой хоосон болчихсон. Мария: Хөөх! Тэр залууг сайн хараагүй юм уу? Уолтер: Харсан л даа, гэхдээ сандарчихсан байх. Дараа санаанд орж магадгүй.',
          why: '«My mind went blank» = толгой хоосон болох, юу ч санахгүй болох. Уолтер дээрэмчнийг харсан ч сандарснаасаа болж царайг нь мартсан.',
          others: 'A — тоосонгүй гэсэн утга алга. B — танихгүй байсан тухай биш, санахгүй байгаа тухай. D — panicky (сандарсан) нь excited (догдолсон, баярласан)-аас өөр. E — «it\'ll come to me later» = дараа санаанд орно гэсэн утгатай, цагдаад очно гэсэн биш.',
        },
        {
          id: 'q38',
          label: '38',
          prompt:
            "Susan: Mr. Wilkings, I've got to run, but I'm leaving the analysis on your desk.\nMr. Wilkings: OK, thanks Susan. How were the results, by the way?\nSusan: In all likelihood, we'll have to rerun the test. The results seem inconclusive.\nMr. Wilkings: I see. I was afraid of that. I'll have a look at it later.\nWhat does Susan mean about the test analysis?",
          options: abc(
            'She will rerun to keep it.',
            'She assumes that it needs to be revised.',
            'She is likely to look through the test.',
            'She is afraid of the test results.',
            'She is quitting the job.',
          ),
          answer: 'B',
          topic: 'Түлхүүр хэллэг: in all likelihood, inconclusive',
          translation:
            'Сюзан: Ноён Уилкингс, би яарах хэрэгтэй байна. Шинжилгээг ширээн дээр тань үлдээлээ. Уилкингс: За баярлалаа. Дашрамд, үр дүн ямар байна? Сюзан: Тестийг дахин хийх байх. Үр дүн нь тодорхой дүгнэлт гаргахад хангалтгүй. Уилкингс: Ойлголоо. Тийм байх вий гэж айж байсан. Дараа харъя.',
          why: '«In all likelihood» = магадгүй, их магадлалтай, өөрөөр хэлбэл таамаглал. «inconclusive» = тодорхой дүгнэлт гаргах боломжгүй. Тиймээс Сюзан шинжилгээг дахин хийх, засах шаардлагатай гэж таамаглаж байна.',
          others: 'A — «keep it» утгагүй. C — «look at it later» гэж хэлсэн нь Уилкингс. D — «afraid» гэдгийг Уилкингс хэлсэн. E — «I\'ve got to run» = яарах хэрэгтэй байна гэсэн хэллэг, ажлаасаа гарах гэсэн биш.',
          tip: 'Харилцан ярианы асуултад хэн юу хэлснийг сайн ялга. Төөрөгдүүлэх хувилбарууд ихэвчлэн нөгөө хүний үгийг ашигладаг.',
        },
      ],
    },
  ],
};
