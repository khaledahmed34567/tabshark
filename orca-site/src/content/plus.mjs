/* Projects, daily problems, the cheat sheet and the comparisons. Every Orca program in this file is run by the build,
   and what the pages show as output is what the engine printed. A program that fails stops the build. */
export const PROJECTS = [
  { id: "todo", level: 1, t: ["A to-do list", "قايمة مهام"], d: ["Add, finish and count tasks. The first program worth keeping.", "ضيف مهام وخلّصها وعدّها. أول برنامج يستاهل تحتفظ بيه."], uses: ["struct", "List", "for"], steps: [["Remove a finished task from the list.", "شيل المهمة اللي خلصت من القايمة."], ["Give every task a day, and print today's only.", "خلّي لكل مهمة يوم، واطبع مهام النهاردة بس."]], code: `struct Task
    title: String
    done: Bool

fn show(tasks: List<Task>)
    for i in 0..<tasks.len()
        let mark = if tasks[i].done then "x" else " "
        say "\${i + 1}. [\${mark}] \${tasks[i].title}"

let tasks = []
tasks.push(Task(title = "Read chapter 4", done = false))
tasks.push(Task(title = "Solve five exercises", done = false))
tasks.push(Task(title = "Call Mona", done = false))
tasks[1].done = true
show(tasks)

let left = 0
for t in tasks
    if not t.done
        left += 1
say "\${left} left"` },
  { id: "words", level: 1, t: ["Count the words", "عدّ الكلمات"], d: ["Which word comes most? A Map answers in one pass.", "أنهي كلمة بتتكرر أكتر؟ الـ Map بيجاوب في لفة واحدة."], uses: ["Map", "String", "sort_by"], steps: [["Leave out words shorter than three letters.", "سيب الكلمات اللي أقل من تلات حروف."], ["Print the three most common words only.", "اطبع أكتر تلات كلمات بس."]], code: `let text = "the sea is wide and the sea is deep and the orca knows the sea"
let seen = Map.new()
for w in text.split(" ")
    seen.set(w, seen.get_or(w, 0) + 1)

let rows = []
for w in seen.keys()
    rows.push([seen.get(w), w])
rows = rows.sort_by(|r| 0 - r[0])

for r in rows
    if r[0] > 1
        say "\${r[1]}: \${r[0]}"` },
  { id: "bank", level: 2, t: ["A small bank", "بنك صغير"], d: ["Money moves, and every operation that can fail says why.", "فلوس بتتحرك، وكل عملية ممكن تفشل بتقول السبب."], uses: ["struct", "Result", "catch"], steps: [["Refuse a transfer from an account to itself.", "ارفض التحويل من الحساب لنفسه."], ["Keep a Stack of what happened, and add undo.", "احتفظ بـ Stack باللي حصل، وضيف تراجع."]], code: `struct Account
    owner: String
    balance: Int

impl Account
    fn deposit(mut self, amount: Int) -> Result<Int, String>
        if amount <= 0
            return err("the amount must be above zero")
        self.balance += amount
        ok(self.balance)

    fn withdraw(mut self, amount: Int) -> Result<Int, String>
        if amount > self.balance
            return err("\${self.owner} has \${self.balance} and asked for \${amount}")
        self.balance -= amount
        ok(self.balance)

let sara = Account(owner = "Sara", balance = 100)
let omar = Account(owner = "Omar", balance = 20)

say sara.deposit(50) catch |e| "refused: \${e}"
say omar.withdraw(70) catch |e| "refused: \${e}"
say sara.withdraw(70) catch |e| "refused: \${e}"
say omar.deposit(70) catch |e| "refused: \${e}"
say "Sara \${sara.balance}, Omar \${omar.balance}"` },
  { id: "maze", level: 3, t: ["Out of the maze", "الخروج من المتاهة"], d: ["The shortest way through a maze, with a Queue and a Set.", "أقصر طريق في متاهة، بـ Queue و Set."], uses: ["Queue", "Set", "BFS"], steps: [["Print the path itself, not only its length.", "اطبع الطريق نفسه مش طوله بس."], ["Let a step cross a corner.", "خلّي الخطوة تنفع بالورب."]], code: `let maze = [
    "S.#.",
    "..#.",
    "#...",
    "##.E"]

fn solve(maze: List<String>) -> Int
    let todo = Queue.new()
    let seen = Set.new()
    todo.enqueue([0, 0, 0])
    seen.add("0,0")
    while todo.len() > 0
        let here = todo.dequeue()
        let r = here[0]
        let c = here[1]
        if maze[r][c] == "E"
            return here[2]
        for step in [[0, 1], [1, 0], [0, -1], [-1, 0]]
            let y = r + step[0]
            let x = c + step[1]
            if y >= 0 and y < maze.len() and x >= 0 and x < 4
                if maze[y][x] != "#" and not seen.has("\${y},\${x}")
                    seen.add("\${y},\${x}")
                    todo.enqueue([y, x, here[2] + 1])
    -1

say "steps: \${solve(maze)}"` },
  { id: "logs", level: 2, t: ["Read a server log", "اقرا سجل سيرفر"], d: ["Find the addresses that fail to sign in again and again.", "طلّع العناوين اللي بتفشل في الدخول مرة ورا مرة."], uses: ["regex", "Map", "split"], steps: [["Count how many different names each address tried.", "عدّ كل عنوان جرّب كام اسم مختلف."], ["Mark an address that failed and then got in.", "علّم على عنوان فشل وبعدها دخل."]], code: `let log = "10:01 failed root from 203.0.113.9
10:01 failed admin from 203.0.113.9
10:02 accepted mona from 192.0.2.14
10:02 failed test from 203.0.113.9
10:03 failed mona from 192.0.2.14"

let bad = Map.new()
for line in log.split("\\n")
    if line.contains("failed")
        let ip = regex.find(line, r"\\d+\\.\\d+\\.\\d+\\.\\d+")
        bad.set(ip, bad.get_or(ip, 0) + 1)

for ip in bad.keys()
    let n = bad.get(ip)
    let word = if n >= 3 then "look at this one" else "a typing mistake, perhaps"
    say "\${ip}: \${n} failed, \${word}"` },
  { id: "tictactoe", level: 2, t: ["X and O", "إكس أو"], d: ["Who won? Eight lines to look at, and one function.", "مين كسب؟ تمن خطوط نبص عليهم، ودالة واحدة."], uses: ["List", "fn", "match"], steps: [["Say when the board is full and nobody won.", "قول لما اللوحة تتملي ومحدش كسب."], ["Write a player that takes the winning square.", "اكتب لاعب بياخد المربع اللي يكسّبه."]], code: `let board = ["X", "O", "X",
             "O", "X", "O",
             "O", " ", "X"]

fn winner(b: List<String>) -> String
    let lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
    for l in lines
        if b[l[0]] != " " and b[l[0]] == b[l[1]] and b[l[1]] == b[l[2]]
            return b[l[0]]
    "nobody"

for r in 0..<3
    say "\${board[r * 3]} | \${board[r * 3 + 1]} | \${board[r * 3 + 2]}"
say "winner: \${winner(board)}"` },
  { id: "shapes", level: 2, t: ["Shapes with one trait", "أشكال بـ trait واحد"], d: ["Different things, asked the same question.", "حاجات مختلفة بتتسأل نفس السؤال."], uses: ["trait", "impl", "dyn"], steps: [["Add a Triangle and change nothing else.", "ضيف Triangle من غير ما تغيّر حاجة تانية."], ["Print the largest shape by name.", "اطبع اسم أكبر شكل."]], code: `trait Shape
    fn area(self) -> Float
    fn name(self) -> String

struct Square
    side: Float

struct Circle
    r: Float

impl Shape for Square
    fn area(self) -> Float
        self.side * self.side
    fn name(self) -> String
        "square"

impl Shape for Circle
    fn area(self) -> Float
        math.PI * self.r * self.r
    fn name(self) -> String
        "circle"

let shapes = [Square(side = 3.0), Circle(r = 1.5)]
let total = 0.0
for s in shapes
    say "\${s.name()}: \${math.round_to(s.area(), 2)}"
    total += s.area()
say "together: \${math.round_to(total, 2)}"` },
  { id: "subnet", level: 3, t: ["A subnet calculator", "حاسبة الشبكات"], d: ["From 192.0.2.77/26 to its network, its last address and its hosts.", "من 192.0.2.77/26 لشبكته وآخر عنوان فيها وعدد أجهزته."], uses: ["math", "List", "fn"], steps: [["Say whether two addresses share a network.", "قول لو عنوانين في نفس الشبكة."], ["Split the network into two halves.", "اقسم الشبكة نصين."]], code: `fn to_number(ip: String) -> Int
    let n = 0
    for part in ip.split(".")
        n = n * 256 + int(part)
    n

fn to_text(n: Int) -> String
    let a = n // 16777216 % 256
    let b = n // 65536 % 256
    let c = n // 256 % 256
    "\${a}.\${b}.\${c}.\${n % 256}"

fn describe(cidr: String)
    let parts = cidr.split("/")
    let size = int(math.pow(2, 32 - int(parts[1])))
    let first = to_number(parts[0]) // size * size
    say cidr
    say "  network:   \${to_text(first)}"
    say "  broadcast: \${to_text(first + size - 1)}"
    say "  hosts:     \${size - 2}"

describe("192.0.2.77/26")
describe("10.4.200.9/20")` },
];

/* One a day. want: each call and what it must print. */
export const DAILY = [
  ["double", 1, "Double it", "ضاعفه", "Write `double(n)`: it gives twice the number.", "اكتب `double(n)`: بترجّع ضعف الرقم.", "fn double(n: Int) -> Int", "n * 2", [["double(4)", "8"], ["double(0)", "0"], ["double(-3)", "-6"]]],
  ["sumto", 1, "Up to n", "لحد n", "Write `sum_to(n)`: 1 + 2 + ... + n.", "اكتب `sum_to(n)`: ‏1 + 2 + ... + n.", "fn sum_to(n: Int) -> Int", "n * (n + 1) // 2", [["sum_to(4)", "10"], ["sum_to(1)", "1"], ["sum_to(100)", "5050"]]],
  ["even", 1, "Is it even?", "زوجي؟", "Write `is_even(n)`: true for an even number.", "اكتب `is_even(n)`: ‏true للرقم الزوجي.", "fn is_even(n: Int) -> Bool", "n % 2 == 0", [["is_even(4)", "true"], ["is_even(7)", "false"], ["is_even(0)", "true"]]],
  ["big", 1, "The largest", "الأكبر", "Write `largest(xs)`: the largest number in a list that is not empty.", "اكتب `largest(xs)`: أكبر رقم في قايمة مش فاضية.", "fn largest(xs: List<Int>) -> Int", "let best = xs[0]\nfor x in xs\n    if x > best\n        best = x\nbest", [["largest([3, 9, 2])", "9"], ["largest([-5, -2, -9])", "-2"], ["largest([7])", "7"]]],
  ["rev", 1, "Backwards", "بالعكس", "Write `backwards(s)`: the text from its end to its start.", "اكتب `backwards(s)`: النص من آخره لأوله.", "fn backwards(s: String) -> String", "let out = \"\"\nfor c in s\n    out = c + out\nout", [["backwards(\"orca\")", "acro"], ["backwards(\"\")", ""], ["backwards(\"ab\")", "ba"]]],
  ["vowels", 1, "Count the vowels", "عدّ حروف العلة", "Write `vowels(s)`: how many of a e i o u are in it.", "اكتب `vowels(s)`: كام حرف من a e i o u جواه.", "fn vowels(s: String) -> Int", "let n = 0\nfor c in s\n    if \"aeiou\".contains(c)\n        n += 1\nn", [["vowels(\"orca\")", "2"], ["vowels(\"rhythm\")", "0"], ["vowels(\"education\")", "5"]]],
  ["pal", 2, "The same both ways", "يتقرا من الناحيتين", "Write `is_palindrome(s)`: true when the text reads the same backwards.", "اكتب `is_palindrome(s)`: ‏true لو النص يتقرا هو هو بالعكس.", "fn is_palindrome(s: String) -> Bool", "let i = 0\nlet j = s.len() - 1\nwhile i < j\n    if s[i] != s[j]\n        return false\n    i += 1\n    j -= 1\ntrue", [["is_palindrome(\"level\")", "true"], ["is_palindrome(\"orca\")", "false"], ["is_palindrome(\"a\")", "true"]]],
  ["fizz", 1, "Fizz and Buzz", "‏Fizz و Buzz", "Write `fizz(n)`: \"Fizz\" for a multiple of 3, \"Buzz\" of 5, \"FizzBuzz\" of both, and the number as text for the rest.", "اكتب `fizz(n)`: ‏\"Fizz\" لمضاعف 3، و \"Buzz\" لمضاعف 5، و \"FizzBuzz\" للاتنين، والرقم كنص لغيرهم.", "fn fizz(n: Int) -> String", "if n % 15 == 0\n    return \"FizzBuzz\"\nif n % 3 == 0\n    return \"Fizz\"\nif n % 5 == 0\n    return \"Buzz\"\n\"${n}\"", [["fizz(9)", "Fizz"], ["fizz(10)", "Buzz"], ["fizz(30)", "FizzBuzz"], ["fizz(7)", "7"]]],
  ["count", 1, "How many times?", "كام مرة؟", "Write `count_of(xs, x)`: how many times x is in the list.", "اكتب `count_of(xs, x)`: ‏x موجودة كام مرة في القايمة.", "fn count_of(xs: List<Int>, x: Int) -> Int", "let n = 0\nfor y in xs\n    if y == x\n        n += 1\nn", [["count_of([1, 2, 1], 1)", "2"], ["count_of([], 1)", "0"], ["count_of([4, 4, 4], 4)", "3"]]],
  ["fact", 2, "Factorial", "المضروب", "Write `fact(n)`: n x (n - 1) x ... x 1, and 1 for zero.", "اكتب `fact(n)`: ‏n x (n - 1) x ... x 1، و 1 للصفر.", "fn fact(n: Int) -> Int", "if n < 2\n    return 1\nn * fact(n - 1)", [["fact(5)", "120"], ["fact(0)", "1"], ["fact(10)", "3628800"]]],
  ["fib", 2, "Fibonacci", "فيبوناتشي", "Write `fib(n)`: fib(0) is 0, fib(1) is 1, and each one after is the sum of the two before it.", "اكتب `fib(n)`: ‏fib(0) بصفر، و fib(1) بواحد، وكل واحد بعدهم مجموع الاتنين اللي قبله.", "fn fib(n: Int) -> Int", "let a = 0\nlet b = 1\nfor i in 0..<n\n    let c = a + b\n    a = b\n    b = c\na", [["fib(0)", "0"], ["fib(1)", "1"], ["fib(10)", "55"], ["fib(30)", "832040"]]],
  ["prime", 2, "Is it prime?", "أولي؟", "Write `prime(n)`: true when only 1 and n divide it. 1 is not prime.", "اكتب `prime(n)`: ‏true لو محدش بيقسمه غير 1 ونفسه. والـ 1 مش أولي.", "fn prime(n: Int) -> Bool", "if n < 2\n    return false\nlet d = 2\nwhile d * d <= n\n    if n % d == 0\n        return false\n    d += 1\ntrue", [["prime(1)", "false"], ["prime(2)", "true"], ["prime(97)", "true"], ["prime(91)", "false"]]],
  ["gcd", 2, "Common divisor", "القاسم المشترك", "Write `common(a, b)`: the largest number that divides both.", "اكتب `common(a, b)`: أكبر رقم بيقسم الاتنين.", "fn common(a: Int, b: Int) -> Int", "while b != 0\n    let r = a % b\n    a = b\n    b = r\na", [["common(12, 18)", "6"], ["common(7, 5)", "1"], ["common(100, 25)", "25"]]],
  ["digits", 1, "Sum the digits", "مجموع الأرقام", "Write `digits(n)`: the sum of the digits of n.", "اكتب `digits(n)`: مجموع خانات n.", "fn digits(n: Int) -> Int", "let s = 0\nwhile n > 0\n    s += n % 10\n    n = n // 10\ns", [["digits(2026)", "10"], ["digits(0)", "0"], ["digits(999)", "27"]]],
  ["uniq", 2, "No repeats", "من غير تكرار", "Write `unique(xs)`: the list without repeats, in the order things first came.", "اكتب `unique(xs)`: القايمة من غير تكرار، بترتيب أول ظهور.", "fn unique(xs: List<Int>) -> List<Int>", "let seen = Set.new()\nlet out = []\nfor x in xs\n    if not seen.has(x)\n        seen.add(x)\n        out.push(x)\nout", [["unique([1, 2, 1, 3, 2])", "[1, 2, 3]"], ["unique([])", "[]"], ["unique([5, 5])", "[5]"]]],
  ["two", 3, "Two that make it", "اتنين يعملوه", "Write `pair(xs, t)`: true when two different places of the list add up to t.", "اكتب `pair(xs, t)`: ‏true لو فيه مكانين مختلفين مجموعهم t.", "fn pair(xs: List<Int>, t: Int) -> Bool", "let seen = Set.new()\nfor x in xs\n    if seen.has(t - x)\n        return true\n    seen.add(x)\nfalse", [["pair([2, 7, 11], 9)", "true"], ["pair([4, 1], 8)", "false"], ["pair([4, 4], 8)", "true"]]],
  ["bin", 2, "In binary", "بالثنائي", "Write `binary(n)`: the number in base two, as text. Zero is \"0\".", "اكتب `binary(n)`: الرقم بالنظام الثنائي كنص. والصفر \"0\".", "fn binary(n: Int) -> String", "if n == 0\n    return \"0\"\nlet s = \"\"\nwhile n > 0\n    s = \"${n % 2}${s}\"\n    n = n // 2\ns", [["binary(5)", "101"], ["binary(0)", "0"], ["binary(255)", "11111111"]]],
  ["brack", 3, "Do the brackets close?", "الأقواس بتتقفل؟", "Write `closed(s)`: true when every ( [ is closed by its own kind, in the right order.", "اكتب `closed(s)`: ‏true لو كل ( [ اتقفل بنوعه وبالترتيب الصح.", "fn closed(s: String) -> Bool", "let st = []\nfor c in s\n    if c == \"(\" or c == \"[\"\n        st.push(c)\n    else\n        if st.len() == 0\n            return false\n        let open = st.pop()\n        if c == \")\" and open != \"(\"\n            return false\n        if c == \"]\" and open != \"[\"\n            return false\nst.len() == 0", [["closed(\"([])\")", "true"], ["closed(\"([)]\")", "false"], ["closed(\"((\")", "false"], ["closed(\"\")", "true"]]],
  ["temp", 1, "To Fahrenheit", "لفهرنهايت", "Write `to_f(c)`: c x 9 / 5 + 32, rounded down to a whole number.", "اكتب `to_f(c)`: ‏c x 9 / 5 + 32، بعدد صحيح لتحت.", "fn to_f(c: Int) -> Int", "c * 9 // 5 + 32", [["to_f(0)", "32"], ["to_f(100)", "212"], ["to_f(37)", "98"]]],
  ["short", 2, "The longest word", "أطول كلمة", "Write `longest(s)`: the longest word; the first one when two are equal.", "اكتب `longest(s)`: أطول كلمة، والأولى لو اتنين زي بعض.", "fn longest(s: String) -> String", "let best = \"\"\nfor w in s.split(\" \")\n    if w.len() > best.len()\n        best = w\nbest", [["longest(\"the sea is wide\")", "wide"], ["longest(\"one two\")", "one"], ["longest(\"orca\")", "orca"]]],
  ["merge", 3, "Merge two sorted lists", "ادمج قايمتين مترتبين", "Write `merge(a, b)`: one sorted list from two sorted lists.", "اكتب `merge(a, b)`: قايمة مترتبة من قايمتين مترتبين.", "fn merge(a: List<Int>, b: List<Int>) -> List<Int>", "let out = []\nlet i = 0\nlet j = 0\nwhile i < a.len() or j < b.len()\n    if j >= b.len() or (i < a.len() and a[i] <= b[j])\n        out.push(a[i])\n        i += 1\n    else\n        out.push(b[j])\n        j += 1\nout", [["merge([1, 4], [2, 3])", "[1, 2, 3, 4]"], ["merge([], [1])", "[1]"], ["merge([5], [])", "[5]"]]],
  ["search", 3, "Halve and look", "نصّ وبص", "Write `find(xs, x)`: the place of x in a sorted list, or -1. Look at the middle each time.", "اكتب `find(xs, x)`: مكان x في قايمة مترتبة، أو -1. بص على النص كل مرة.", "fn find(xs: List<Int>, x: Int) -> Int", "let lo = 0\nlet hi = xs.len() - 1\nwhile lo <= hi\n    let mid = (lo + hi) // 2\n    if xs[mid] == x\n        return mid\n    if xs[mid] < x\n        lo = mid + 1\n    else\n        hi = mid - 1\n-1", [["find([1, 3, 5, 7], 5)", "2"], ["find([1, 3], 2)", "-1"], ["find([], 1)", "-1"]]],
  ["ip", 3, "Is it an address?", "ده عنوان؟", "Write `is_ip(s)`: four parts, each a number from 0 to 255.", "اكتب `is_ip(s)`: أربع أجزاء، كل واحد رقم من 0 لـ 255.", "fn is_ip(s: String) -> Bool", "let parts = s.split(\".\")\nif parts.len() != 4\n    return false\nfor p in parts\n    if not regex.is_match(p, r\"^\\d{1,3}$\")\n        return false\n    if int(p) > 255\n        return false\ntrue", [["is_ip(\"192.0.2.7\")", "true"], ["is_ip(\"192.0.2\")", "false"], ["is_ip(\"1.2.3.256\")", "false"], ["is_ip(\"a.b.c.d\")", "false"]]],
  ["caesar", 3, "Shift the letters", "زحزح الحروف", "Write `shift(s, k)`: each small letter moves k places forward, and z goes round to a.", "اكتب `shift(s, k)`: كل حرف صغير يتقدم k أماكن، وبعد z نرجع لـ a.", "fn shift(s: String, k: Int) -> String", "let abc = \"abcdefghijklmnopqrstuvwxyz\"\nlet out = \"\"\nfor c in s\n    let i = 0\n    while i < 26 and abc[i] != c\n        i += 1\n    out = if i < 26 then out + abc[(i + k) % 26] else out + c\nout", [["shift(\"abc\", 1)", "bcd"], ["shift(\"xyz\", 3)", "abc"], ["shift(\"a b\", 2)", "c d"]]],
  ["steps", 2, "The road to one", "الطريق للواحد", "Halve an even number; an odd one becomes 3n + 1. Write `steps(n)`: how many steps until 1.", "الزوجي يتقسم على 2، والفردي يبقى 3n + 1. اكتب `steps(n)`: كام خطوة لحد 1.", "fn steps(n: Int) -> Int", "let k = 0\nwhile n != 1\n    n = if n % 2 == 0 then n // 2 else 3 * n + 1\n    k += 1\nk", [["steps(1)", "0"], ["steps(6)", "8"], ["steps(27)", "111"]]],
  ["avg", 1, "The average", "المتوسط", "Write `mean(xs)`: the average, and 0.0 for an empty list.", "اكتب `mean(xs)`: المتوسط، و 0.0 للقايمة الفاضية.", "fn mean(xs: List<Float>) -> Float", "if xs.len() == 0\n    return 0.0\nlet s = 0.0\nfor x in xs\n    s += x\ns / xs.len()", [["mean([1.0, 2.0, 4.5])", "2.5"], ["mean([3.5])", "3.5"]]],
  ["rot", 2, "Turn the list", "لف القايمة", "Write `turn(xs, k)`: the last k things move to the front. k is not above the length.", "اكتب `turn(xs, k)`: آخر k عناصر يروحوا الأول. و k مش أكبر من الطول.", "fn turn(xs: List<Int>, k: Int) -> List<Int>", "let out = []\nlet n = xs.len()\nfor i in 0..<n\n    out.push(xs[(i + n - k) % n])\nout", [["turn([1, 2, 3, 4], 1)", "[4, 1, 2, 3]"], ["turn([1, 2, 3], 0)", "[1, 2, 3]"], ["turn([1, 2], 2)", "[1, 2]"]]],
  ["anag", 3, "The same letters", "نفس الحروف", "Write `same_letters(a, b)`: true when one is the other in another order.", "اكتب `same_letters(a, b)`: ‏true لو واحدة هي التانية بترتيب مختلف.", "fn same_letters(a: String, b: String) -> Bool", "let m = Map.new()\nfor c in a\n    m.set(c, m.get_or(c, 0) + 1)\nfor c in b\n    m.set(c, m.get_or(c, 0) - 1)\nfor k in m.keys()\n    if m.get(k) != 0\n        return false\ntrue", [["same_letters(\"listen\", \"silent\")", "true"], ["same_letters(\"aab\", \"abb\")", "false"], ["same_letters(\"a\", \"ab\")", "false"]]],
  ["best", 3, "The best stretch", "أحسن جزء", "Write `best_run(xs)`: the largest sum of things that stand side by side.", "اكتب `best_run(xs)`: أكبر مجموع لعناصر جنب بعض.", "fn best_run(xs: List<Int>) -> Int", "let best = xs[0]\nlet run = 0\nfor x in xs\n    run = if run > 0 then run + x else x\n    if run > best\n        best = run\nbest", [["best_run([-2, 1, -3, 4, -1, 2, 1, -5, 4])", "6"], ["best_run([-3, -1])", "-1"], ["best_run([5])", "5"]]],
  ["pack", 3, "Say it shorter", "قولها أقصر", "Write `pack(s)`: \"aaab\" becomes \"a3b1\".", "اكتب `pack(s)`: ‏\"aaab\" تبقى \"a3b1\".", "fn pack(s: String) -> String", "let out = \"\"\nlet i = 0\nwhile i < s.len()\n    let j = i\n    while j < s.len() and s[j] == s[i]\n        j += 1\n    out = \"${out}${s[i]}${j - i}\"\n    i = j\nout", [["pack(\"aaab\")", "a3b1"], ["pack(\"\")", ""], ["pack(\"abc\")", "a1b1c1"]]],
].map(([id, level, en, ar, den, dar, head, sol, want]) => ({ id, level, t: [en, ar], d: [den, dar], head, sol, want }));

export const SHEET = [
  { t: ["Names and values", "أسماء وقيم"], items: [
    [["A name that may change, and one that may not", "اسم ممكن يتغير، واسم ثابت"], `let score = 10\nscore += 5\nconst limit = 100\nsay score\nsay limit`],
    [["Text with values inside it", "نص جواه قيم"], `let name = "Sara"\nlet age = 21\nsay "\${name} is \${age}, and \${age + 1} next year"`],
    [["Numbers: divide, whole divide, remainder", "أرقام: قسمة، قسمة صحيحة، باقي"], `say 7 / 2\nsay 7 // 2\nsay 7 % 2`],
    [["Two names swap, and a list taken apart", "اسمين يتبدلوا، وقايمة بتتفك"], `let a = 1\nlet b = 2\na, b = b, a\nsay a, b\nlet [first, ...rest] = [1, 2, 3]\nsay rest`],
    [["Shape a number inside text", "شكل الرقم جوه النص"], `say "\${1234.5:,.2f}"\nsay "\${0.5:.0%}"\nsay "\${7:03}"`] ] },
  { t: ["Decide and repeat", "قرر وكرر"], items: [
    [["if, else if, else", "‏if و else if و else"], `let t = 31\nif t > 35\n    say "hot"\nelse if t > 25\n    say "warm"\nelse\n    say "cool"`],
    [["if on one line", "‏if في سطر"], `let n = 4\nsay if n % 2 == 0 then "even" else "odd"`],
    [["for: 1..3 takes the 3, and 0..<3 stops before it", "‏for: ‏1..3 بياخد الـ 3، و 0..<3 بيقف قبلها"], `for i in 1..3\n    say i\nfor i in 0..<3\n    say i`],
    [["while, with break and continue", "‏while مع break و continue"], `let i = 0\nwhile true\n    i += 1\n    if i == 2\n        continue\n    if i > 4\n        break\n    say i`],
    [["match", "‏match"], `let n = 7\nsay match n\n    0 then "zero"\n    1..9 then "one digit"\n    _ then "more"`],
    [["repeat, and a step with by", "‏repeat، وخطوة بـ by"], `repeat 2\n    say "hi"\nfor i in 0..10 by 5\n    say i`] ] },
  { t: ["Functions", "الدوال"], items: [
    [["A function; its last line is its answer", "دالة، وآخر سطر هو الناتج"], `fn area(w: Int, h: Int) -> Int\n    w * h\nsay area(3, 4)`],
    [["A default value", "قيمة افتراضية"], `fn greet(name: String, word: String = "hello") -> String\n    "\${word}, \${name}"\nsay greet("Omar")\nsay greet("Omar", "welcome")`],
    [["A small function with no name", "دالة صغيرة من غير اسم"], `let xs = [1, 2, 3]\nsay xs.map(|x| x * x)\nsay xs.filter(|x| x > 1)`],
    [["Pipe a value, and join two functions", "مرّر قيمة، ووصّل دالتين"], `fn up(s: String) -> String = s.upper()\nfn loud(s: String) -> String = s + "!"\nsay "orca" |> up |> loud\nlet shout = up >> loud\nsay shout("hi")`] ] },
  { t: ["Collections", "المجموعات"], items: [
    [["A list in one line, and its last items", "قايمة في سطر، وآخر عناصرها"], `let xs = [x * x for x in 1..5 if x.is_odd()]\nsay xs\nsay xs[-1]\nsay [0, ...xs]`],
    [["List", "‏List"], `let xs = [3, 1, 2]\nxs.push(9)\nsay xs[0]\nsay xs.len()\nsay xs`],
    [["Map", "‏Map"], `let ages = Map.new()\nages.set("Sara", 21)\nsay ages.get("Sara")\nsay ages.get_or("Omar", 0)\nsay ages.has("Omar")`],
    [["Set", "‏Set"], `let s = Set.new()\ns.add("a")\ns.add("a")\nsay s.len()`],
    [["Stack and Queue", "‏Stack و Queue"], `let s = Stack.new()\ns.push(1)\ns.push(2)\nsay s.pop()\nlet q = Queue.new()\nq.enqueue(1)\nq.enqueue(2)\nsay q.dequeue()`] ] },
  { t: ["Your own types", "أنواعك إنت"], items: [
    [["A copy with one change", "نسخة بتغيير واحد"], `struct Point\n    x: Int\n    y: Int\nlet p = Point(1, 2)\nlet q = p with {x = 5}\nsay p.x, " ", q.x`],
    [["A struct with methods", "‏struct بدوال"], `struct Counter\n    n: Int\nimpl Counter\n    fn up(mut self)\n        self.n += 1\nlet c = Counter(n = 0)\nc.up()\nc.up()\nsay c.n`],
    [["A trait", "‏trait"], `trait Speaks\n    fn voice(self) -> String\nstruct Orca\n    name: String\nimpl Speaks for Orca\n    fn voice(self) -> String\n        "\${self.name} clicks"\nsay Orca(name = "Luna").voice()`] ] },
  { t: ["When it can fail", "لما ممكن يفشل"], items: [
    [["Result and catch", "‏Result و catch"], `fn half(n: Int) -> Result<Int, String>\n    if n % 2 != 0\n        return err("\${n} is odd")\n    ok(n // 2)\nsay half(8) catch |e| 0\nsay half(7) catch |e| e`] ] },
];

/* The same task in four languages. Orca is run by the build; the others were run by tools/compare-tests.mjs. */
export const COMPARE = [
  { id: "hello", t: ["Text with a value in it", "نص جواه قيمة"], out: "hello, Sara", orca: `let name = "Sara"\nsay "hello, \${name}"`, python: `name = "Sara"\nprint(f"hello, {name}")`, js: "const name = \"Sara\";\nconsole.log(`hello, ${name}`);", java: `String name = "Sara";\nSystem.out.println("hello, " + name);` },
  { id: "loop", t: ["Add the even numbers", "اجمع الأرقام الزوجية"], out: "30", orca: `let sum = 0\nfor i in 0..10\n    if i % 2 == 0\n        sum += i\nsay sum`, python: `total = 0\nfor i in range(11):\n    if i % 2 == 0:\n        total += i\nprint(total)`, js: `let sum = 0;\nfor (let i = 0; i < 11; i++) {\n  if (i % 2 === 0) sum += i;\n}\nconsole.log(sum);`, java: `int sum = 0;\nfor (int i = 0; i < 11; i++) {\n    if (i % 2 == 0) sum += i;\n}\nSystem.out.println(sum);` },
  { id: "map", t: ["Count things", "عدّ الحاجات"], out: "2", orca: `let seen = Map.new()\nfor w in ["a", "b", "a"]\n    seen.set(w, seen.get_or(w, 0) + 1)\nsay seen.get("a")`, python: `seen = {}\nfor w in ["a", "b", "a"]:\n    seen[w] = seen.get(w, 0) + 1\nprint(seen["a"])`, js: `const seen = new Map();\nfor (const w of ["a", "b", "a"]) {\n  seen.set(w, (seen.get(w) ?? 0) + 1);\n}\nconsole.log(seen.get("a"));`, java: `var seen = new java.util.HashMap<String, Integer>();\nfor (String w : new String[]{"a", "b", "a"}) {\n    seen.merge(w, 1, Integer::sum);\n}\nSystem.out.println(seen.get("a"));` },
  { id: "error", t: ["A function that may fail", "دالة ممكن تفشل"], out: "cannot divide by zero", orca: `fn divide(a: Int, b: Int) -> Result<Int, String>\n    if b == 0\n        return err("cannot divide by zero")\n    ok(a // b)\nsay divide(8, 0) catch |e| e`, python: `def divide(a, b):\n    if b == 0:\n        raise ValueError("cannot divide by zero")\n    return a // b\ntry:\n    print(divide(8, 0))\nexcept ValueError as e:\n    print(e)`, js: `function divide(a, b) {\n  if (b === 0) throw new Error("cannot divide by zero");\n  return Math.trunc(a / b);\n}\ntry {\n  console.log(divide(8, 0));\n} catch (e) {\n  console.log(e.message);\n}`, java: `java.util.function.IntBinaryOperator divide = (a, b) -> {\n    if (b == 0) throw new IllegalArgumentException("cannot divide by zero");\n    return a / b;\n};\ntry {\n    System.out.println(divide.applyAsInt(8, 0));\n} catch (IllegalArgumentException e) {\n    System.out.println(e.getMessage());\n}` },
  { id: "type", t: ["A type of your own", "نوع من عندك"], out: "Omar, 90", orca: `struct Student\n    name: String\n    mark: Int\nlet s = Student(name = "Omar", mark = 90)\nsay "\${s.name}, \${s.mark}"`, python: `from dataclasses import dataclass\n@dataclass\nclass Student:\n    name: str\n    mark: int\ns = Student("Omar", 90)\nprint(f"{s.name}, {s.mark}")`, js: "class Student {\n  constructor(name, mark) {\n    this.name = name;\n    this.mark = mark;\n  }\n}\nconst s = new Student(\"Omar\", 90);\nconsole.log(`${s.name}, ${s.mark}`);", java: `record Student(String name, int mark) {}\nvar s = new Student("Omar", 90);\nSystem.out.println(s.name() + ", " + s.mark());` },
];
