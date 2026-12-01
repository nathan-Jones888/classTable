const test = require('node:test')
const assert = require('node:assert/strict')
const { expandScheduleGrid, parseCourseDetailRows } = require('./schedule.js')

const row = {
  '课程名称': '测试课程',
  '课程编号': 'S003010',
  '教学班编号': 'class-1',
  '上课时间': '14-17周：周一 5-6节，周五 1-2节',
  '上课教室': '2-411(主校区),2-412(主校区)',
}

function block(room, classId = 'class-1') {
  return `测试课程（S003010）\n测试班（${classId}）\n学院\n${room} ${room} 教师`
}

function grid(monday = block('2-411'), friday = block('2-412')) {
  return expandScheduleGrid([
    ['节次', '星期一', '星期二', '星期三', '星期四', '星期五'],
    ['1', '', '', '', '', friday],
    ['2', '', '', '', '', ''],
    ['5', monday, '', '', '', ''],
    ['6', '', '', '', '', ''],
  ], [
    { s: { r: 1, c: 5 }, e: { r: 2, c: 5 } },
    { s: { r: 3, c: 1 }, e: { r: 4, c: 1 } },
  ])
}

test('matches classrooms to weekday and section, including merged cells and overlapping courses', () => {
  const courses = parseCourseDetailRows([row], 'detail', [grid(`${block('2-412', 'other')}\n------------------\n${block('2-411')}`)])
  assert.deepEqual(courses.map((course) => [course.weekday, course.classroom]), [[1, '2-411'], [5, '2-412']])
  assert.deepEqual(courses[0].weeks, [14, 15, 16, 17])
})

test('does not guess when a classroom is ambiguous or a section is missing', () => {
  const ambiguous = grid(`${block('2-411')}\n------------------\n${block('2-412')}`)
  const missing = grid()
  missing[4][1] = ''
  for (const candidate of [ambiguous, missing, []]) {
    const courses = parseCourseDetailRows([row], 'detail', [candidate])
    assert.equal(courses[0].classroom, '地点待确认：2-411,2-412')
  }
})

test('keeps a single classroom without an arrangement grid', () => {
  const courses = parseCourseDetailRows([{ ...row, '上课教室': '2-411(主校区)' }])
  assert.deepEqual(courses.map((course) => course.classroom), ['2-411', '2-411'])
})
