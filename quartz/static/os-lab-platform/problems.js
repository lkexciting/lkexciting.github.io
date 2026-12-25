/* OS 上机考试复习题库 —— 12 道纯 C 编程题（全部按 WSL /home/lkexciting/os-labs 真实源码改写：调度算法 + 内存地址翻译）
 * 每题格式：starter(待补全) + solution(可编译参考) + tests(stdin/expected)
 * 编译: gcc -std=gnu11 -O2 -Wall -Wextra -pthread
 */
const PROBLEMS = [
  {
    id: "01", no: "01", title: "计算跨了几页（WSL defs.h 版）", category: "内存·Bonus",
    tags: ["分页", "PGSIZE", "PGROUNDDOWN"], level: 1,
    brief: "用 WSL defs.h 的 PGSIZE / PGROUNDDOWN 宏，求半开区间 [start, end) 跨越的页数。",
    statement: "<p>对齐你 WSL <code>lab5/arch/riscv/include/defs.h</code>：<code>PGSIZE 0x1000</code>、<code>PGROUNDDOWN(addr) = (addr &amp; ~(PGSIZE-1))</code>、<code>PGROUNDUP(addr)</code>。</p><p>给定十六进制半开区间 <code>[start, end)</code>，求它落在几个不同的物理页里；<code>start == end</code> 返回 0。</p>",
    params: [],
    requirements: "<ul><li>实现 <code>int pages_crossed(uint64_t start, uint64_t end)</code>。</li><li>直接用 <code>PGROUNDDOWN</code> 宏，不要手写 <code>/ PGSIZE</code> 算式。</li><li>最后一个被覆盖的字节是 <code>end - 1</code>，必须先判 <code>end &lt;= start</code> 防止下溢。</li></ul>",
    io: {"input": "一行两个十六进制整数：start end", "output": "一个十进制整数：跨页数"},
    header: "#include <stdio.h>\n#include <stdint.h>\n\n/* 对齐 WSL lab5/arch/riscv/include/defs.h */\n#define PGSIZE 0x1000\n#define PGROUNDUP(addr)   ((addr + PGSIZE - 1) & (~(PGSIZE - 1)))\n#define PGROUNDDOWN(addr) (addr & (~(PGSIZE - 1)))\n\nint pages_crossed(uint64_t start, uint64_t end);",
    hint: "PGROUNDDOWN(end - 1) 与 PGROUNDDOWN(start) 相差几个 PGSIZE 就跨了几页，再加一。",
    explanation: "<p>来自 <code>defs.h:65-69</code> 的三个宏是实验里所有地址对齐的基础：</p><pre><code>#define PGSIZE 0x1000\n#define PGROUNDUP(addr)   ((addr + PGSIZE - 1) &amp; (~(PGSIZE - 1)))\n#define PGROUNDDOWN(addr) (addr &amp; (~(PGSIZE - 1)))</code></pre><p>公式：<code>(PGROUNDDOWN(end-1) - PGROUNDDOWN(start)) / PGSIZE + 1</code>。<code>end</code> 恰好落在页边界时不会多算一页，因为减一后落回上一页。</p>",
    starter: "#include <stdio.h>\n#include <stdint.h>\n\n/* 对齐 WSL lab5/arch/riscv/include/defs.h */\n#define PGSIZE 0x1000\n#define PGROUNDUP(addr)   ((addr + PGSIZE - 1) & (~(PGSIZE - 1)))\n#define PGROUNDDOWN(addr) (addr & (~(PGSIZE - 1)))\n\nint pages_crossed(uint64_t start, uint64_t end) {\n    (void)start; (void)end;\n    /* TODO: 半开区间 [start, end)，用 PGROUNDDOWN 计算跨页数 */\n    return 0;\n}\n\nint main(void) {\n    unsigned long long s, e;\n    if (scanf(\"%llx %llx\", &s, &e) != 2) return 0;\n    printf(\"%d\\n\", pages_crossed(s, e));\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#include <stdint.h>\n\n/* 对齐 WSL lab5/arch/riscv/include/defs.h */\n#define PGSIZE 0x1000\n#define PGROUNDUP(addr)   ((addr + PGSIZE - 1) & (~(PGSIZE - 1)))\n#define PGROUNDDOWN(addr) (addr & (~(PGSIZE - 1)))\n\nint pages_crossed(uint64_t start, uint64_t end) {\n    if (end <= start) return 0;\n    /* 最后一个被覆盖的字节是 end-1；先存变量避免宏参数展开出 -Wparentheses */\n    uint64_t last = end - 1;\n    return (int)((PGROUNDDOWN(last) - PGROUNDDOWN(start)) / PGSIZE + 1);\n}\n\nint main(void) {\n    unsigned long long s, e;\n    if (scanf(\"%llx %llx\", &s, &e) != 2) return 0;\n    printf(\"%d\\n\", pages_crossed(s, e));\n    return 0;\n}\n",
    tests: [
          {
                "name": "样例 1 · 恰好一页",
                "input": "0 1000\n",
                "expected": "1\n",
                "hidden": false
          },
          {
                "name": "样例 2 · 跨两页",
                "input": "1 1001\n",
                "expected": "2\n",
                "hidden": false
          },
          {
                "name": "边界 · 空区间",
                "input": "2000 2000\n",
                "expected": "0\n",
                "hidden": false
          },
          {
                "name": "隐藏 · 跨 3 页且起点贴尾",
                "input": "fff 2001\n",
                "expected": "3\n",
                "hidden": true
          }
    ]
  },
  {
    id: "02", no: "02", title: "查询三级页表 get_pte（WSL vm.c 原版）", category: "内存·Bonus",
    tags: ["Sv39", "get_pte", "RWX判据"], level: 3,
    brief: "照抄你 lab5 vm.c 的 get_pte：for level=2..0 循环 + R/W/X 全 0 判中间层。",
    statement: "<p>函数签名、循环与判据全部对齐 <code>lab5/arch/riscv/kernel/vm.c:174</code> 的 <code>int get_pte(uint64_t *pgtbl, uint64_t va, uint64_t *pte_out)</code>。</p><p>纯 C 里用 <code>mem</code> 数组模拟物理内存，令 <code>PA2VA_OFFSET = (uint64_t)mem</code>，于是源码里的 <code>(ppn &lt;&lt; 12) + PA2VA_OFFSET</code> 就能直接索引下一级页表。</p><p>输入依次是 <code>l2_pte l1_pte l0_pte vpn2 vpn1 vpn0</code>（十六进制 PTE、十进制索引），主函数已把三级表项填好并拼出 <code>va</code>；你只需实现 <code>get_pte</code>，输出 <code>ret pte_out</code>。</p>",
    params: [],
    requirements: "<ul><li><code>for (int level = 2; level &gt;= 0; level--)</code>，索引 <code>(va &gt;&gt; (level*9+12)) &amp; 0x1FF</code>。</li><li>任一级 <code>!(pte &amp; 0x1)</code> 立即返回 <code>-1</code>。</li><li><code>ppn = (pte &gt;&gt; 10) &amp; 0xFFFFFFFFFF</code>。</li><li><strong>R/W/X 全 0</strong>（<code>!(pte &amp; 0x8) &amp;&amp; !(pte &amp; 0x4) &amp;&amp; !(pte &amp; 0x2)</code>）才是中间层，跳到 <code>(ppn &lt;&lt; 12) + PA2VA_OFFSET</code>；否则是叶子，写 <code>*pte_out</code> 返回 0。</li></ul>",
    io: {"input": "一行 6 个值：l2_pte l1_pte l0_pte vpn2 vpn1 vpn0", "output": "ret pte_out（ret 为 0 或 -1，pte_out 为十六进制）"},
    header: "#include <stdio.h>\n#include <stdint.h>\n#include <string.h>\n\n/* 用 mem 模拟物理内存，使 (ppn << 12) + PA2VA_OFFSET 可索引页表 */\n#define PGSIZE 0x1000\n#define PA2VA_OFFSET ((uint64_t)mem)\nstatic uint64_t mem[8192] __attribute__((aligned(0x1000)));  /* 64 KiB = 16 页 */\n\n/* 对齐 WSL lab5/arch/riscv/kernel/vm.c:174 */\nint get_pte(uint64_t *pgtbl, uint64_t va, uint64_t *pte_out);",
    hint: "for (int level = 2; level >= 0; level--) { vpn=(va>>(level*9+12))&0x1FF; ... R/W/X 全 0 才下钻 }",
    explanation: "<p>这是你 <code>vm.c:174-189</code> 的原版逻辑，和早期手册里的「三数组逐级判 V」写法不同：你的实现靠 <strong>R/W/X 三位全为 0</strong> 判断「该项指向下一级页表」，这也是 <code>create_mapping</code> 中间层只置 <code>0x1</code> 的原因。</p><p>注意循环结束仍返回 <code>-1</code>：Sv39 合法叶子必然在第 0 层前被 R/W/X 判据截住，走完三层说明结构非法。</p>",
    starter: "#include <stdio.h>\n#include <stdint.h>\n#include <string.h>\n\n/* 用 mem 模拟物理内存，使 (ppn << 12) + PA2VA_OFFSET 可索引页表 */\n#define PGSIZE 0x1000\n#define PA2VA_OFFSET ((uint64_t)mem)\nstatic uint64_t mem[8192] __attribute__((aligned(0x1000)));  /* 64 KiB = 16 页 */\n\nint get_pte(uint64_t *pgtbl, uint64_t va, uint64_t *pte_out) {\n    (void)pgtbl; (void)va; (void)pte_out;\n    /* TODO: 对齐 WSL vm.c 的 get_pte：for level=2..0，R/W/X 全 0 判中间层 */\n    return -1;\n}\n\nint main(void) {\n    unsigned long long l2_pte, l1_pte, l0_pte;\n    int vpn2, vpn1, vpn0;\n    if (scanf(\"%llx %llx %llx %d %d %d\", &l2_pte, &l1_pte, &l0_pte,\n              &vpn2, &vpn1, &vpn0) != 6) return 0;\n    uint64_t *pgtbl = (uint64_t *)PA2VA_OFFSET;\n    pgtbl[vpn2] = l2_pte;\n    if (l2_pte & 0x1) {\n        uint64_t *l1 = (uint64_t *)(((l2_pte >> 10) << 12) + PA2VA_OFFSET);\n        l1[vpn1] = l1_pte;\n        if ((l1_pte & 0x1) && !(l1_pte & 0xe)) {\n            uint64_t *l0 = (uint64_t *)(((l1_pte >> 10) << 12) + PA2VA_OFFSET);\n            l0[vpn0] = l0_pte;\n        }\n    }\n    uint64_t va = ((uint64_t)vpn2 << 30) | ((uint64_t)vpn1 << 21) | ((uint64_t)vpn0 << 12);\n    uint64_t out = 0;\n    int ret = get_pte(pgtbl, va, &out);\n    printf(\"%d %llx\\n\", ret, (unsigned long long)out);\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#include <stdint.h>\n#include <string.h>\n\n/* 用 mem 模拟物理内存，使 (ppn << 12) + PA2VA_OFFSET 可索引页表 */\n#define PGSIZE 0x1000\n#define PA2VA_OFFSET ((uint64_t)mem)\nstatic uint64_t mem[8192] __attribute__((aligned(0x1000)));  /* 64 KiB = 16 页 */\n\nint get_pte(uint64_t *pgtbl, uint64_t va, uint64_t *pte_out) {\n    uint64_t *table = pgtbl;\n    for (int level = 2; level >= 0; level--) {\n        uint64_t vpn = (va >> (level * 9 + 12)) & 0x1FF;\n        uint64_t pte = table[vpn];\n        if (!(pte & 0x1)) return -1;\n        uint64_t ppn = (pte >> 10) & 0xFFFFFFFFFF;\n        if (!(pte & 0x8) && !(pte & 0x4) && !(pte & 0x2)) {\n            table = (uint64_t *)((ppn << 12) + PA2VA_OFFSET);\n        } else {\n            *pte_out = pte;\n            return 0;\n        }\n    }\n    return -1;\n}\n\nint main(void) {\n    unsigned long long l2_pte, l1_pte, l0_pte;\n    int vpn2, vpn1, vpn0;\n    if (scanf(\"%llx %llx %llx %d %d %d\", &l2_pte, &l1_pte, &l0_pte,\n              &vpn2, &vpn1, &vpn0) != 6) return 0;\n    uint64_t *pgtbl = (uint64_t *)PA2VA_OFFSET;\n    pgtbl[vpn2] = l2_pte;\n    if (l2_pte & 0x1) {\n        uint64_t *l1 = (uint64_t *)(((l2_pte >> 10) << 12) + PA2VA_OFFSET);\n        l1[vpn1] = l1_pte;\n        if ((l1_pte & 0x1) && !(l1_pte & 0xe)) {\n            uint64_t *l0 = (uint64_t *)(((l1_pte >> 10) << 12) + PA2VA_OFFSET);\n            l0[vpn0] = l0_pte;\n        }\n    }\n    uint64_t va = ((uint64_t)vpn2 << 30) | ((uint64_t)vpn1 << 21) | ((uint64_t)vpn0 << 12);\n    uint64_t out = 0;\n    int ret = get_pte(pgtbl, va, &out);\n    printf(\"%d %llx\\n\", ret, (unsigned long long)out);\n    return 0;\n}\n",
    tests: [
          {
                "name": "样例 1 · 正常三级命中",
                "input": "401 801 c07 100 0 0\n",
                "expected": "0 c07\n",
                "hidden": false
          },
          {
                "name": "样例 2 · 根表 V=0",
                "input": "0 801 c07 100 0 0\n",
                "expected": "-1 0\n",
                "hidden": false
          },
          {
                "name": "样例 3 · 叶子 V=0",
                "input": "401 801 c06 100 0 0\n",
                "expected": "-1 0\n",
                "hidden": false
          },
          {
                "name": "隐藏 · 一级有 R 位即当叶子",
                "input": "401 803 c07 100 0 0\n",
                "expected": "0 803\n",
                "hidden": true
          }
    ]
  },
  {
    id: "03", no: "03", title: "建立三级映射 create_mapping（WSL vm.c 原版）", category: "内存·Bonus",
    tags: ["create_mapping", "PA2VA_OFFSET", "PTE"], level: 3,
    brief: "照抄你 lab5 vm.c 的 create_mapping：逐页三级映射、中间层只置 V、叶子写 PPN|perm。",
    statement: "<p>对齐 <code>lab5/arch/riscv/kernel/vm.c:29</code> 的 <code>create_mapping(pgtbl, va, pa, sz, perm)</code>，用 <code>kalloc_sim</code> 代替内核的 <code>kalloc</code>，其余控制流逐行一致。</p><p>输入 <code>va pa sz perm</code>（均十六进制，<code>sz</code> 为字节数），输出起点对应的 <code>l2_pte l1_pte l0_pte</code>。</p>",
    params: [],
    requirements: "<ul><li>按 <code>offset += PGSIZE</code> 逐页处理，<code>current_va = va+offset</code>、<code>current_pa = pa+offset</code>。</li><li>三级索引：<code>(va &gt;&gt; 30) &amp; 0x1ff</code>、<code>(va &gt;&gt; 21) &amp; 0x1ff</code>、<code>(va &gt;&gt; 12) &amp; 0x1ff</code>。</li><li>中间层无效时分配新页并清零，项值 <code>((next_pa &gt;&gt; 12) &lt;&lt; 10) | 0x1</code>：<strong>只置 V，R/W/X 全 0</strong>。</li><li>访问下一级页表前必须 <code>(ppn &lt;&lt; 12) + PA2VA_OFFSET</code> 转成虚拟地址；叶子写 <code>((current_pa &gt;&gt; 12) &lt;&lt; 10) | perm</code>。</li></ul>",
    io: {"input": "一行四个十六进制整数：va pa sz perm", "output": "三个十六进制 PTE：l2_pte l1_pte l0_pte"},
    header: "#include <stdio.h>\n#include <stdint.h>\n#include <string.h>\n\n/* 用 mem 模拟物理内存；页 0 作根页表，kalloc_sim 从页 1 起分配 */\n#define PGSIZE 0x1000\n#define PA2VA_OFFSET ((uint64_t)mem)\nstatic uint64_t mem[8192] __attribute__((aligned(0x1000)));\nstatic uint64_t next_pa = PGSIZE;\n\nuint64_t kalloc_sim(void) {\n    uint64_t pa = next_pa;\n    next_pa += PGSIZE;\n    uint64_t va = pa + PA2VA_OFFSET;   /* 与内核 kalloc() 一样返回虚拟地址 */\n    memset((void *)va, 0, PGSIZE);\n    return va;\n}\n\n/* 对齐 WSL lab5/arch/riscv/kernel/vm.c:29 */\nvoid create_mapping(uint64_t *pgtbl, uint64_t va, uint64_t pa,\n                    uint64_t sz, uint64_t perm);",
    hint: "缺页就 kalloc_sim 一页并清零，父项只置 0x1；叶子项用 current_pa 的 PPN 拼 perm。",
    explanation: "<p>你 <code>vm.c:36-71</code> 的关键设计：父 PTE 存物理页号（<code>&gt;&gt;12 &lt;&lt;10</code>），中间层权限只置 <code>0x1</code>（V），这样 <code>get_pte</code> 才能用「R/W/X 全 0」识别它指向下一级页表。</p><p>另一个必背点：<code>next_pa = (uint64_t)next - PA2VA_OFFSET</code> 把虚拟地址还原成物理地址，反查时再加 <code>PA2VA_OFFSET</code>。</p><p>权限参考 <code>setup_vm_final</code>：text=<code>0x0b</code>(V|R|X)、rodata=<code>0x03</code>(V|R)、data/stack=<code>0x07</code>(V|R|W)、缺页处理=<code>0x1f</code>(V|R|W|X|U)。</p>",
    starter: "#include <stdio.h>\n#include <stdint.h>\n#include <string.h>\n\n/* 用 mem 模拟物理内存；页 0 作根页表，kalloc_sim 从页 1 起分配 */\n#define PGSIZE 0x1000\n#define PA2VA_OFFSET ((uint64_t)mem)\nstatic uint64_t mem[8192] __attribute__((aligned(0x1000)));\nstatic uint64_t next_pa = PGSIZE;\n\nuint64_t kalloc_sim(void) {\n    uint64_t pa = next_pa;\n    next_pa += PGSIZE;\n    uint64_t va = pa + PA2VA_OFFSET;   /* 与内核 kalloc() 一样返回虚拟地址 */\n    memset((void *)va, 0, PGSIZE);\n    return va;\n}\n\n/* 对齐 WSL lab5/arch/riscv/kernel/vm.c:29 */\nvoid create_mapping(uint64_t *pgtbl, uint64_t va, uint64_t pa,\n                    uint64_t sz, uint64_t perm);\nvoid create_mapping(uint64_t *pgtbl, uint64_t va, uint64_t pa,\n                    uint64_t sz, uint64_t perm) {\n    (void)pgtbl; (void)va; (void)pa; (void)sz; (void)perm;\n    /* TODO: 对齐 WSL vm.c：逐页建三级映射，中间层只置 V，叶子写 PPN|perm */\n}\n\nint main(void) {\n    unsigned long long va, pa, sz, perm;\n    if (scanf(\"%llx %llx %llx %llx\", &va, &pa, &sz, &perm) != 4) return 0;\n    uint64_t *pgtbl = (uint64_t *)PA2VA_OFFSET;\n    create_mapping(pgtbl, va, pa, sz, perm);\n    uint64_t vpn2 = (va >> 30) & 0x1ff;\n    uint64_t vpn1 = (va >> 21) & 0x1ff;\n    uint64_t vpn0 = (va >> 12) & 0x1ff;\n    uint64_t *l1 = (uint64_t *)(((pgtbl[vpn2] >> 10) << 12) + PA2VA_OFFSET);\n    uint64_t *l0 = (uint64_t *)(((l1[vpn1] >> 10) << 12) + PA2VA_OFFSET);\n    printf(\"%llx %llx %llx\\n\", (unsigned long long)pgtbl[vpn2],\n           (unsigned long long)l1[vpn1], (unsigned long long)l0[vpn0]);\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#include <stdint.h>\n#include <string.h>\n\n#define PGSIZE 0x1000\n#define PA2VA_OFFSET ((uint64_t)mem)\nstatic uint64_t mem[8192] __attribute__((aligned(0x1000)));\nstatic uint64_t next_pa = PGSIZE;\n\nuint64_t kalloc_sim(void) {\n    uint64_t pa = next_pa;\n    next_pa += PGSIZE;\n    uint64_t va = pa + PA2VA_OFFSET;   /* 与内核 kalloc() 一样返回虚拟地址 */\n    memset((void *)va, 0, PGSIZE);\n    return va;\n}\n\nvoid create_mapping(uint64_t *pgtbl, uint64_t va, uint64_t pa,\n                    uint64_t sz, uint64_t perm) {\n    for (uint64_t offset = 0; offset < sz; offset += PGSIZE) {\n        uint64_t current_va = va + offset;\n        uint64_t current_pa = pa + offset;\n        uint64_t vpn2 = (current_va >> 30) & 0x1ff;\n        uint64_t vpn1 = (current_va >> 21) & 0x1ff;\n        uint64_t vpn0 = (current_va >> 12) & 0x1ff;\n\n        if (!(pgtbl[vpn2] & 0x1)) {\n            uint64_t *next = (uint64_t *)kalloc_sim();\n            uint64_t next_pa_v = (uint64_t)next - PA2VA_OFFSET;\n            pgtbl[vpn2] = ((next_pa_v >> 12) << 10) | 0x1;\n        }\n        uint64_t *level1 = (uint64_t *)(\n            ((pgtbl[vpn2] >> 10) << 12) + PA2VA_OFFSET);\n\n        if (!(level1[vpn1] & 0x1)) {\n            uint64_t *next = (uint64_t *)kalloc_sim();\n            uint64_t next_pa_v = (uint64_t)next - PA2VA_OFFSET;\n            level1[vpn1] = ((next_pa_v >> 12) << 10) | 0x1;\n        }\n        uint64_t *level0 = (uint64_t *)(\n            ((level1[vpn1] >> 10) << 12) + PA2VA_OFFSET);\n\n        level0[vpn0] = ((current_pa >> 12) << 10) | perm;\n    }\n}\n\nint main(void) {\n    unsigned long long va, pa, sz, perm;\n    if (scanf(\"%llx %llx %llx %llx\", &va, &pa, &sz, &perm) != 4) return 0;\n    uint64_t *pgtbl = (uint64_t *)PA2VA_OFFSET;\n    create_mapping(pgtbl, va, pa, sz, perm);\n    uint64_t vpn2 = (va >> 30) & 0x1ff;\n    uint64_t vpn1 = (va >> 21) & 0x1ff;\n    uint64_t vpn0 = (va >> 12) & 0x1ff;\n    uint64_t *l1 = (uint64_t *)(((pgtbl[vpn2] >> 10) << 12) + PA2VA_OFFSET);\n    uint64_t *l0 = (uint64_t *)(((l1[vpn1] >> 10) << 12) + PA2VA_OFFSET);\n    printf(\"%llx %llx %llx\\n\", (unsigned long long)pgtbl[vpn2],\n           (unsigned long long)l1[vpn1], (unsigned long long)l0[vpn0]);\n    return 0;\n}\n",
    tests: [
          {
                "name": "样例 1 · 单页映射",
                "input": "ffffffe000000000 80000000 1000 7\n",
                "expected": "401 801 20000007\n",
                "hidden": false
          },
          {
                "name": "样例 2 · 跨 2 页",
                "input": "ffffffe000000000 80000000 2000 b\n",
                "expected": "401 801 2000000b\n",
                "hidden": false
          },
          {
                "name": "隐藏 · 跨 vpn1 边界",
                "input": "ffffffe0001ff000 80000000 2000 3\n",
                "expected": "401 801 20000003\n",
                "hidden": true
          }
    ]
  },
  {
    id: "05", no: "05", title: "模拟 do_timer + schedule（Lab2 原版联合）", category: "调度·必考",
    tags: ["调度", "Lab2 原版", "必考"], level: 3,
    brief: "按 WSL lab2/proc.c 指针版同时实现 do_timer 与 schedule，state=0 可运行、uint64_t counter。",
    statement: "<p>完全对齐你 WSL <code>lab2/arch/riscv/kernel/proc.c</code> 的调度器骨架：<code>task[]</code> 是指针数组、<code>current</code> 是指针、<code>counter / priority</code> 是 <code>uint64_t</code>、<code>TASK_RUNNING</code> 为 <strong>0</strong>。</p><p>输入 <code>n ticks</code>，接着 n 行 <code>pid priority counter state</code>；每次时钟中断调 <code>do_timer()</code>。你要同时实现 <code>schedule()</code> 与 <code>do_timer()</code>，输出格式与 Lab2 一致：<code>switch to [PID = %d PRIORITY = %llu COUNTER = %llu]</code> 和 <code>SET [...]</code>。</p>",
    params: [],
    requirements: "<ul><li><code>do_timer</code>：<code>current == idle || current-&gt;counter == 0</code> 立即 <code>schedule(); return;</code>；否则 <code>current-&gt;counter--</code>，减到 0 再 <code>schedule()</code>。</li><li><code>schedule</code>：<code>uint64_t max_counter = 0; task_t *next = idle;</code>，从 <code>i=1</code> 起找 <code>state == TASK_RUNNING &amp;&amp; counter &gt; max_counter</code>。</li><li><code>max_counter &gt; 0</code> 时 <code>switch_to(next); return;</code>；全 0 则全体 <code>counter = priority</code> 并打印 <code>SET</code>，回到循环开头重选（用 <code>round &lt; 2</code> 防 priority 全 0 死循环）。</li></ul>",
    io: {"input": "第一行 n ticks；接着 n 行 pid priority counter state（state=0 可运行）", "output": "每次 switch_to 与 SET 的打印，格式同 Lab2"},
    header: "#include <stdio.h>\n#include <stdint.h>\n\n/* 对齐 WSL lab2/arch/riscv/include/proc.h 与 kernel/proc.c */\n#define MAXN 8\n#define TASK_RUNNING 0\n\ntypedef struct {\n    int pid;\n    uint64_t priority, counter;\n    int state;                 // TASK_RUNNING(0) 可运行，非 0 不可运行\n} task_t;\n\nstatic task_t pool[MAXN];\nstatic task_t *task[MAXN];     // 指针数组，对齐 Lab2\nstatic task_t *idle, *current;\nstatic int n;\n\nvoid schedule(void);\nvoid do_timer(void);\n\n/* C 层维护指针与打印；内核里这里调 __switch_to(prev, next) */\nvoid switch_to(task_t *next) {\n    if (current == next) return;\n    printf(\"switch to [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n           next->pid, (unsigned long long)next->priority,\n           (unsigned long long)next->counter);\n    current = next;\n}",
    hint: "schedule 用 while/round 两轮 + max_counter=0；do_timer 先排除 idle 和 0 再减一。",
    explanation: "<p>三个采分点全来自 <code>lab2/proc.c:89-142</code>：<code>max_counter</code> 从 0 起（写成 -1 会把 counter=0 的进程选上）、严格大于保留小 pid、全 0 才按 priority 重装填并重选。</p><p><code>counter</code> 是无符号数，<code>do_timer</code> 里先判 <code>== 0</code> 再 <code>--</code> 才不会下溢到 <code>2^64-1</code>；<code>current</code> 是指针，判 idle 要比地址 <code>current == idle</code>。</p><p>只想单练某一个函数，做第 12 题（schedule）、第 13 题（do_timer）；想对齐手册，见 §1.1 原版。</p>",
    starter: "#include <stdio.h>\n#include <stdint.h>\n\n/* 对齐 WSL lab2/arch/riscv/include/proc.h 与 kernel/proc.c */\n#define MAXN 8\n#define TASK_RUNNING 0\n\ntypedef struct {\n    int pid;\n    uint64_t priority, counter;\n    int state;                 // TASK_RUNNING(0) 可运行，非 0 不可运行\n} task_t;\n\nstatic task_t pool[MAXN];\nstatic task_t *task[MAXN];     // 指针数组，对齐 Lab2\nstatic task_t *idle, *current;\nstatic int n;\n\nvoid schedule(void);\nvoid do_timer(void);\n\n/* C 层维护指针与打印；内核里这里调 __switch_to(prev, next) */\nvoid switch_to(task_t *next) {\n    if (current == next) return;\n    printf(\"switch to [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n           next->pid, (unsigned long long)next->priority,\n           (unsigned long long)next->counter);\n    current = next;\n}\n/* TODO: 按 Lab2 原版实现 schedule：选 counter 最大，全 0 按 priority 重置后重选 */\nvoid schedule(void) {\n}\n\n/* TODO: 按 Lab2 原版实现 do_timer：idle/归零立即调度，否则 counter-- */\nvoid do_timer(void) {\n}\n\nint main(void) {\n    int ticks, i;\n    if (scanf(\"%d %d\", &n, &ticks) != 2) return 0;\n    for (i = 0; i < n; i++) {\n        unsigned long long pr, ct;\n        task[i] = &pool[i];\n        if (scanf(\"%d %llu %llu %d\", &task[i]->pid, &pr, &ct,\n                  &task[i]->state) != 4) return 0;\n        task[i]->priority = (uint64_t)pr;\n        task[i]->counter = (uint64_t)ct;\n    }\n    idle = task[0];\n    current = idle;\n    for (i = 0; i < ticks; i++) do_timer();\n    printf(\"\\n\");\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#include <stdint.h>\n\n/* 对齐 WSL lab2/arch/riscv/include/proc.h 与 kernel/proc.c */\n#define MAXN 8\n#define TASK_RUNNING 0\n\ntypedef struct {\n    int pid;\n    uint64_t priority, counter;\n    int state;                 // TASK_RUNNING(0) 可运行，非 0 不可运行\n} task_t;\n\nstatic task_t pool[MAXN];\nstatic task_t *task[MAXN];     // 指针数组，对齐 Lab2\nstatic task_t *idle, *current;\nstatic int n;\n\nvoid schedule(void);\nvoid do_timer(void);\n\n/* C 层维护指针与打印；内核里这里调 __switch_to(prev, next) */\nvoid switch_to(task_t *next) {\n    if (current == next) return;\n    printf(\"switch to [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n           next->pid, (unsigned long long)next->priority,\n           (unsigned long long)next->counter);\n    current = next;\n}\nvoid schedule(void) {\n    for (int round = 0; round < 2; round++) {\n        uint64_t max_counter = 0;\n        task_t *next = idle;\n        for (int i = 1; i < n; i++) {\n            if (task[i]->state == TASK_RUNNING\n                && task[i]->counter > max_counter) {\n                max_counter = task[i]->counter;\n                next = task[i];\n            }\n        }\n        if (max_counter > 0) {\n            switch_to(next);\n            return;\n        }\n        for (int i = 1; i < n; i++) {\n            if (task[i]->state == TASK_RUNNING) {\n                task[i]->counter = task[i]->priority;\n                printf(\"SET [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n                       task[i]->pid,\n                       (unsigned long long)task[i]->priority,\n                       (unsigned long long)task[i]->counter);\n            }\n        }\n    }\n}\n\nvoid do_timer(void) {\n    if (current == idle || current->counter == 0) {\n        schedule();\n        return;\n    }\n    current->counter--;\n    if (current->counter == 0) {\n        schedule();\n    }\n}\n\nint main(void) {\n    int ticks, i;\n    if (scanf(\"%d %d\", &n, &ticks) != 2) return 0;\n    for (i = 0; i < n; i++) {\n        unsigned long long pr, ct;\n        task[i] = &pool[i];\n        if (scanf(\"%d %llu %llu %d\", &task[i]->pid, &pr, &ct,\n                  &task[i]->state) != 4) return 0;\n        task[i]->priority = (uint64_t)pr;\n        task[i]->counter = (uint64_t)ct;\n    }\n    idle = task[0];\n    current = idle;\n    for (i = 0; i < ticks; i++) do_timer();\n    printf(\"\\n\");\n    return 0;\n}\n",
    tests: [
          {
                "name": "样例 1 · 含重置轮",
                "input": "4 8\n0 0 0 0\n1 2 2 0\n2 1 1 0\n3 3 3 0\n",
                "expected": "switch to [PID = 3 PRIORITY = 3 COUNTER = 3]\nswitch to [PID = 1 PRIORITY = 2 COUNTER = 2]\nswitch to [PID = 2 PRIORITY = 1 COUNTER = 1]\nSET [PID = 1 PRIORITY = 2 COUNTER = 2]\nSET [PID = 2 PRIORITY = 1 COUNTER = 1]\nSET [PID = 3 PRIORITY = 3 COUNTER = 3]\nswitch to [PID = 3 PRIORITY = 3 COUNTER = 3]\n\n",
                "hidden": false
          },
          {
                "name": "样例 2 · 单进程重置",
                "input": "2 3\n0 0 0 0\n1 5 1 0\n",
                "expected": "switch to [PID = 1 PRIORITY = 5 COUNTER = 1]\nSET [PID = 1 PRIORITY = 5 COUNTER = 5]\n\n",
                "hidden": false
          },
          {
                "name": "边界 · 平局取小 pid",
                "input": "3 1\n0 0 0 0\n1 4 2 0\n2 4 2 0\n",
                "expected": "switch to [PID = 1 PRIORITY = 4 COUNTER = 2]\n\n",
                "hidden": false
          },
          {
                "name": "隐藏 · 跳过不可运行",
                "input": "3 2\n0 0 0 0\n1 9 9 1\n2 2 2 0\n",
                "expected": "switch to [PID = 2 PRIORITY = 2 COUNTER = 2]\n\n",
                "hidden": true
          }
    ]
  },
  {
    id: "06", no: "06", title: "FCFS / SJF 等待时间", category: "调度·必考",
    tags: ["调度", "FCFS", "SJF"], level: 2,
    brief: "非抢占调度下，算所有进程的等待时间总和。",
    statement: `<p>给定 <code>n</code> 个进程的到达时间 <code>at</code> 和服务时间 <code>bt</code>，分别用 <strong>FCFS</strong>（先来先服务）和 <strong>SJF</strong>（短作业优先，非抢占）调度，输出各自的<strong>等待时间总和</strong>。</p>
      <p>两者都是非抢占的：进程一旦上 CPU 就跑到结束。SJF 在已到达的进程里挑 <code>bt</code> 最小的；平局按进程下标小的优先。</p>`,
    params: [
      { name: "at", desc: "到达时间" },
      { name: "bt", desc: "服务时间" },
      { name: "n", desc: "进程数" }
    ],
    requirements: `<ul><li>实现 <code>int fcfs_wait(proc_t p[], int n)</code> 和 <code>int sjf_wait(proc_t p[], int n)</code>。</li>
      <li>函数内部会重置 <code>done</code> 标记，保证两次调用互不干扰。</li>
      <li>若当前没有已到达的进程，时间要跳到最早到达时刻（CPU 空闲）。</li></ul>`,
    io: { input: "第一行 n；接着 n 行 at bt", output: "一行两个整数：FCFS 总等待时间 SJF 总等待时间" },
    header: `typedef struct { int at, bt, done, fin; } proc_t;\n\nint fcfs_wait(proc_t p[], int n);\nint sjf_wait(proc_t p[], int n);`,
    hint: `等待时间 = 开始执行时刻 - 到达时间；用变量 t 累计当前时刻。`,
    explanation: `<p>这类题的通用套路：维护当前时刻 <code>t</code>，每次从「已到达且未执行」的进程里按策略挑一个，累计 <code>t - at</code> 到等待时间，然后 <code>t += bt</code>。</p>
      <p>别忘 CPU 空闲的情况：若没有进程到达，<code>t</code> 要跳到最早的 <code>at</code>，否则会算出错误的等待时间。</p>`,
    starter: `#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, done, fin; } proc_t;\n\n/* 返回所有进程等待时间之和 */\nint fcfs_wait(proc_t p[], int n) {\n    /* TODO */\n    return 0;\n}\n\nint sjf_wait(proc_t p[], int n) {\n    /* TODO */\n    return 0;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf("%d", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf("%d %d", &p[i].at, &p[i].bt);\n    printf("%d %d\\n", fcfs_wait(p, n), sjf_wait(p, n));\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, done, fin; } proc_t;\n\nint fcfs_wait(proc_t p[], int n) {\n    for (int i = 0; i < n; i++) p[i].done = 0;\n    int t = 0, wait = 0;\n    for (int k = 0; k < n; k++) {\n        int best = -1;\n        for (int i = 0; i < n; i++)\n            if (!p[i].done && p[i].at <= t) { best = i; break; }\n        if (best == -1) {\n            for (int i = 0; i < n; i++)\n                if (!p[i].done && (best == -1 || p[i].at < p[best].at)) best = i;\n            t = p[best].at;\n        }\n        wait += t - p[best].at;\n        t += p[best].bt;\n        p[best].done = 1;\n    }\n    return wait;\n}\n\nint sjf_wait(proc_t p[], int n) {\n    for (int i = 0; i < n; i++) p[i].done = 0;\n    int t = 0, wait = 0;\n    for (int k = 0; k < n; k++) {\n        int best = -1;\n        for (int i = 0; i < n; i++) {\n            if (p[i].done || p[i].at > t) continue;\n            if (best == -1 || p[i].bt < p[best].bt ||\n                (p[i].bt == p[best].bt && i < best)) best = i;\n        }\n        if (best == -1) {\n            int earliest = -1;\n            for (int i = 0; i < n; i++)\n                if (!p[i].done && (earliest == -1 || p[i].at < p[earliest].at)) earliest = i;\n            t = p[earliest].at;\n            /* 跳到最早到达时刻后，按 SJF 重新挑最短的 */\n            for (int i = 0; i < n; i++) {\n                if (p[i].done || p[i].at > t) continue;\n                if (best == -1 || p[i].bt < p[best].bt ||\n                    (p[i].bt == p[best].bt && i < best)) best = i;\n            }\n        }\n        wait += t - p[best].at;\n        t += p[best].bt;\n        p[best].done = 1;\n    }\n    return wait;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf("%d", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf("%d %d", &p[i].at, &p[i].bt);\n    printf("%d %d\\n", fcfs_wait(p, n), sjf_wait(p, n));\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "3\n0 5\n1 3\n2 2\n", expected: "10 9\n" },
      { name: "样例 2 · 同时到达", input: "2\n0 4\n0 2\n", expected: "4 2\n" },
      { name: "边界 · CPU 空闲", input: "2\n5 3\n5 1\n", expected: "3 1\n" },
      { name: "隐藏 · 单进程", input: "1\n0 7\n", expected: "0 0\n", hidden: true }
    ]
  },

  {
    id: "07", no: "07", title: "RR 时间片轮转", category: "调度·必考",
    tags: ["调度", "RR"], level: 2,
    brief: "输出 RR 调度下每次上 CPU 的进程 pid。",
    statement: `<p>实现时间片轮转（Round Robin）调度。所有进程按输入顺序入队，每次从队头取出一个进程，让它运行 <code>min(剩余时间, q)</code> 这么长时间，并输出它的 pid。</p>
      <p>若剩余时间大于 0，重新入队尾；否则不再入队。队列空时结束。</p>`,
    params: [
      { name: "pid", desc: "进程号" },
      { name: "remain", desc: "剩余服务时间" },
      { name: "q", desc: "时间片" }
    ],
    requirements: `<ul><li>实现 <code>void rr(proc_t p[], int n, int q)</code>，逐个打印 pid（空格分隔）。</li>
      <li>时间片用完但进程没结束，必须<strong>重新入队尾</strong>。</li>
      <li>已结束的进程不要再入队。</li></ul>`,
    io: { input: "第一行 n q；接着 n 行 pid remain", output: "每次上 CPU 的 pid，空格分隔，最后换行" },
    header: `typedef struct { int pid, remain; } proc_t;\nvoid rr(proc_t p[], int n, int q);`,
    hint: `用数组当队列：head/tail 两个下标，入队 queue[tail++]=i，出队 i=queue[head++]。`,
    explanation: `<p>RR 是最容易写错的调度题，坑集中在两点：</p>
      <ul><li>用完整服务时间而不是 <code>min(remain, q)</code> 来扣减，导致最后一次输出次数不对。</li>
      <li>队列用固定数组时，重新入队会让 tail 增长超过 n——本题用简单数组队列即可（每个进程最多入队 <code>ceil(remain/q)</code> 次，把数组开大些就行）。</li></ul>`,
    starter: `#include <stdio.h>\n#define MAXN 32\ntypedef struct { int pid, remain; } proc_t;\n\n/* 逐个打印上 CPU 的 pid */\nvoid rr(proc_t p[], int n, int q) {\n    /* TODO: 在这里实现 */\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, q, i;\n    if (scanf("%d %d", &n, &q) != 2) return 0;\n    for (i = 0; i < n; i++) scanf("%d %d", &p[i].pid, &p[i].remain);\n    rr(p, n, q);\n    printf("\\n");\n    return 0;\n}\n`,
    solution: `#include <stdio.h>\n#define MAXN 32\ntypedef struct { int pid, remain; } proc_t;\n\nvoid rr(proc_t p[], int n, int q) {\n    int queue[MAXN * 16], head = 0, tail = 0;\n    for (int i = 0; i < n; i++) queue[tail++] = i;\n    int first = 1;\n    while (head < tail) {\n        int i = queue[head++];\n        int run = p[i].remain < q ? p[i].remain : q;\n        p[i].remain -= run;\n        printf("%s%d", first ? "" : " ", p[i].pid);\n        first = 0;\n        if (p[i].remain > 0) queue[tail++] = i;\n    }\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, q, i;\n    if (scanf("%d %d", &n, &q) != 2) return 0;\n    for (i = 0; i < n; i++) scanf("%d %d", &p[i].pid, &p[i].remain);\n    rr(p, n, q);\n    printf("\\n");\n    return 0;\n}\n`,
    tests: [
      { name: "样例 1", input: "2 2\n1 5\n2 3\n", expected: "1 2 1 2 1\n" },
      { name: "样例 2 · 时间片 1", input: "3 1\n1 2\n2 1\n3 1\n", expected: "1 2 3 1\n" },
      { name: "边界 · 一片跑完", input: "2 5\n1 3\n2 2\n", expected: "1 2\n" },
      { name: "隐藏 · 单进程", input: "1 2\n7 5\n", expected: "7 7 7\n", hidden: true }
    ]
  },



  {
    id: "08", no: "08", title: "分页地址转换（WSL Sv39 / PA2VA_OFFSET 版）", category: "内存·Bonus",
    tags: ["Sv39", "PPN", "PA2VA_OFFSET"], level: 2,
    brief: "用 WSL defs.h 的 PGSIZE/PHY_START/PA2VA_OFFSET 和 vm.c 的 PPN 提取公式做地址翻译。",
    statement: "<p>对齐 <code>lab5/arch/riscv/include/defs.h</code> 的常量：<code>PGSIZE 0x1000</code>、<code>PHY_START 0x80000000</code>、<code>PHY_END = PHY_START + 128MiB</code>、<code>VM_START 0xffffffe000000000</code>、<code>PA2VA_OFFSET = VM_START - PHY_START</code>。</p><p>输入十六进制 <code>va pte</code>（叶子页表项），输出 <code>vpn2 vpn1 vpn0 pa</code>；若 PTE 的 V 位为 0，或算出的物理地址落在 <code>[PHY_START, PHY_END)</code> 之外，最后一项输出 <code>FAULT</code>。</p>",
    params: [],
    requirements: "<ul><li>实现 <code>uint64_t sv39_pa(uint64_t va, uint64_t pte)</code>，无效返回 <code>UINT64_MAX</code>。</li><li><code>vpn2=(va&gt;&gt;30)&amp;0x1ff</code>、<code>vpn1=(va&gt;&gt;21)&amp;0x1ff</code>、<code>vpn0=(va&gt;&gt;12)&amp;0x1ff</code>。</li><li>PPN 提取照抄 <code>vm.c:180</code>：<code>(pte &gt;&gt; 10) &amp; 0xFFFFFFFFFFULL</code>。</li><li><code>pa = (ppn &lt;&lt; 12) | (va &amp; (PGSIZE-1))</code>，并检查 <code>PHY_START &lt;= pa &lt; PHY_END</code>。</li></ul>",
    io: {"input": "一行两个十六进制整数：va pte", "output": "vpn2 vpn1 vpn0 pa（十六进制），或末项为 FAULT"},
    header: "#include <stdio.h>\n#include <stdint.h>\n\n/* 对齐 WSL lab5/arch/riscv/include/defs.h */\n#define PGSIZE 0x1000\n#define PHY_START 0x80000000ULL\n#define PHY_SIZE  (128 * 1024 * 1024ULL)\n#define PHY_END   (PHY_START + PHY_SIZE)\n#define VM_START  0xffffffe000000000ULL\n#define PA2VA_OFFSET (VM_START - PHY_START)\n\n/* 叶子 PTE 有效时返回物理地址，否则返回 UINT64_MAX */\nuint64_t sv39_pa(uint64_t va, uint64_t pte);",
    hint: "PPN = (pte >> 10) & 0xFFFFFFFFFFULL; pa = (ppn << 12) | (va & 0xfff);",
    explanation: "<p>在 WSL 源码里 <code>ppn = (pte &gt;&gt; 10) &amp; 0xFFFFFFFFFF</code> 出现在 <code>get_pte</code>（<code>vm.c:180</code>），而 <code>(ppn &lt;&lt; 12) + PA2VA_OFFSET</code> 是页表项物理页号转虚拟地址的标准写法（<code>vm.c:53, 67, 182</code>）。</p><p>反向关系：<code>va = pa + PA2VA_OFFSET</code>、<code>pa = va - PA2VA_OFFSET</code>；所以内核里直接从 <code>current-&gt;pgd</code>（虚拟地址）减去 <code>PA2VA_OFFSET</code> 得到 <code>satp</code> 要的页表根物理页号。</p>",
    starter: "#include <stdio.h>\n#include <stdint.h>\n\n/* 对齐 WSL lab5/arch/riscv/include/defs.h */\n#define PGSIZE 0x1000\n#define PHY_START 0x80000000ULL\n#define PHY_SIZE  (128 * 1024 * 1024ULL)\n#define PHY_END   (PHY_START + PHY_SIZE)\n#define VM_START  0xffffffe000000000ULL\n#define PA2VA_OFFSET (VM_START - PHY_START)\n\n/* 叶子 PTE 有效时返回物理地址，否则返回 UINT64_MAX */\nuint64_t sv39_pa(uint64_t va, uint64_t pte);\nuint64_t sv39_pa(uint64_t va, uint64_t pte) {\n    (void)va; (void)pte;\n    /* TODO: 判 V 位；提取 PPN=(pte>>10)&0xFFFFFFFFFF；pa=(ppn<<12)|offset；越界返回 UINT64_MAX */\n    return UINT64_MAX;\n}\n\nint main(void) {\n    unsigned long long va_in, pte_in;\n    if (scanf(\"%llx %llx\", &va_in, &pte_in) != 2) return 0;\n    uint64_t va = va_in, pte = pte_in;\n    uint64_t vpn2 = (va >> 30) & 0x1ff;\n    uint64_t vpn1 = (va >> 21) & 0x1ff;\n    uint64_t vpn0 = (va >> 12) & 0x1ff;\n    uint64_t pa = sv39_pa(va, pte);\n    if (pa == UINT64_MAX) printf(\"%llx %llx %llx FAULT\\n\",\n           (unsigned long long)vpn2, (unsigned long long)vpn1,\n           (unsigned long long)vpn0);\n    else printf(\"%llx %llx %llx %llx\\n\",\n           (unsigned long long)vpn2, (unsigned long long)vpn1,\n           (unsigned long long)vpn0, (unsigned long long)pa);\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#include <stdint.h>\n\n/* 对齐 WSL lab5/arch/riscv/include/defs.h */\n#define PGSIZE 0x1000\n#define PHY_START 0x80000000ULL\n#define PHY_SIZE  (128 * 1024 * 1024ULL)\n#define PHY_END   (PHY_START + PHY_SIZE)\n#define VM_START  0xffffffe000000000ULL\n#define PA2VA_OFFSET (VM_START - PHY_START)\n\n/* 叶子 PTE 有效时返回物理地址，否则返回 UINT64_MAX */\nuint64_t sv39_pa(uint64_t va, uint64_t pte);\nuint64_t sv39_pa(uint64_t va, uint64_t pte) {\n    if (!(pte & 0x1)) return UINT64_MAX;          /* V=0 无效 */\n    uint64_t ppn = (pte >> 10) & 0xFFFFFFFFFFULL; /* WSL vm.c:180 */\n    uint64_t pa = (ppn << 12) | (va & (PGSIZE - 1));\n    if (pa < PHY_START || pa >= PHY_END) return UINT64_MAX;\n    return pa;\n}\n\nint main(void) {\n    unsigned long long va_in, pte_in;\n    if (scanf(\"%llx %llx\", &va_in, &pte_in) != 2) return 0;\n    uint64_t va = va_in, pte = pte_in;\n    uint64_t vpn2 = (va >> 30) & 0x1ff;\n    uint64_t vpn1 = (va >> 21) & 0x1ff;\n    uint64_t vpn0 = (va >> 12) & 0x1ff;\n    uint64_t pa = sv39_pa(va, pte);\n    if (pa == UINT64_MAX) printf(\"%llx %llx %llx FAULT\\n\",\n           (unsigned long long)vpn2, (unsigned long long)vpn1,\n           (unsigned long long)vpn0);\n    else printf(\"%llx %llx %llx %llx\\n\",\n           (unsigned long long)vpn2, (unsigned long long)vpn1,\n           (unsigned long long)vpn0, (unsigned long long)pa);\n    return 0;\n}\n",
    tests: [
          {
                "name": "样例 1 · 正常翻译",
                "input": "ffffffe000001234 20000007\n",
                "expected": "180 0 1 80000234\n",
                "hidden": false
          },
          {
                "name": "样例 2 · V=0 触发 FAULT",
                "input": "ffffffe000001234 20000006\n",
                "expected": "180 0 1 FAULT\n",
                "hidden": false
          },
          {
                "name": "样例 3 · 越界物理地址",
                "input": "ffffffe000001234 24000007\n",
                "expected": "180 0 1 FAULT\n",
                "hidden": true
          },
          {
                "name": "隐藏 · 高位 VPN 与页内偏移",
                "input": "ffffffe07f802abc 2000080b\n",
                "expected": "181 1fc 2 80002abc\n",
                "hidden": true
          }
    ]
  },
  {
    id: "09",
    no: "09",
    title: "HRRN 高响应比优先",
    category: "调度·必考",
    tags: [
      "调度",
      "HRRN",
      "响应比"
    ],
    level: 3,
    brief: "每次在已到达进程中选响应比最高的，输出等待时间总和。",
    statement: "<p>高响应比优先（HRRN）是<strong>非抢占</strong>算法。每次要选下一个上 CPU 的进程时，在所有已到达且未完成的进程中计算响应比：</p>\n      <p style=\"text-align:center\">响应比 = (等待时间 + 服务时间) / 服务时间</p>\n      <p>选响应比最高的；平局按进程下标小的优先。若当前没有已到达的进程，时钟跳到最早到达时刻。</p>\n      <p>输出所有进程等待时间之和（等待时间 = 开始执行时刻 - 到达时间）。</p>",
    params: [
      {
        name: "at",
        desc: "到达时间"
      },
      {
        name: "bt",
        desc: "服务时间"
      },
      {
        name: "n",
        desc: "进程数"
      }
    ],
    requirements: "<ul><li>实现 <code>int hrrn_wait(proc_t p[], int n)</code>。</li>\n      <li>响应比用 <code>double</code> 比较，不能用整数除法。</li>\n      <li>CPU 空闲时（没有已到达进程）要跳到最早 <code>at</code>。</li></ul>",
    io: {
      input: "第一行 n；接着 n 行 at bt",
      output: "一个整数：HRRN 总等待时间"
    },
    header: "typedef struct { int at, bt, done; } proc_t;\nint hrrn_wait(proc_t p[], int n);",
    hint: "等待 = t - at；每次选 (t-at+bt)/bt 最大的。",
    explanation: "<p>HRRN 是 FCFS 和 SJF 的折中：老进程等待时间长，响应比自然高，不会被饿死；短进程服务时间短，响应比也高。所以它既照顾老进程又照顾短作业。</p>\n      <p>和 SJF 的唯一区别就是「挑哪个」：SJF 挑 <code>bt</code> 最小，HRRN 挑 <code>(t-at+bt)/bt</code> 最大。其余主循环（维护 <code>t</code>、跳空闲、累计等待）完全一样。</p>",
    starter: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, done; } proc_t;\n\n/* 返回 HRRN 下所有进程等待时间之和 */\nint hrrn_wait(proc_t p[], int n) {\n    /* TODO: 在这里实现 */\n    return 0;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d\", &p[i].at, &p[i].bt);\n    printf(\"%d\\n\", hrrn_wait(p, n));\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, done; } proc_t;\n\nint hrrn_wait(proc_t p[], int n) {\n    for (int i = 0; i < n; i++) p[i].done = 0;\n    int t = 0, wait = 0;\n    for (int k = 0; k < n; k++) {\n        int best = -1;\n        double best_r = -1;\n        for (int i = 0; i < n; i++) {\n            if (p[i].done || p[i].at > t) continue;\n            double r = (double)(t - p[i].at + p[i].bt) / p[i].bt;\n            if (r > best_r) { best_r = r; best = i; }\n        }\n        if (best == -1) {\n            for (int i = 0; i < n; i++)\n                if (!p[i].done && (best == -1 || p[i].at < p[best].at)) best = i;\n            t = p[best].at;\n            double best_r2 = -1;\n            for (int i = 0; i < n; i++) {\n                if (p[i].done || p[i].at > t) continue;\n                double r = (double)(t - p[i].at + p[i].bt) / p[i].bt;\n                if (r > best_r2) { best_r2 = r; best = i; }\n            }\n        }\n        wait += t - p[best].at;\n        t += p[best].bt;\n        p[best].done = 1;\n    }\n    return wait;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d\", &p[i].at, &p[i].bt);\n    printf(\"%d\\n\", hrrn_wait(p, n));\n    return 0;\n}\n",
    tests: [
      {
        name: "样例 1",
        input: "3\n0 5\n1 3\n2 2\n",
        expected: "9\n"
      },
      {
        name: "样例 2 · 同时到达按响应比",
        input: "3\n0 5\n0 3\n0 2\n",
        expected: "12\n"
      },
      {
        name: "边界 · CPU 空闲",
        input: "2\n5 3\n5 1\n",
        expected: "3\n"
      },
      {
        name: "隐藏 · 长作业先到",
        input: "2\n0 10\n1 2\n",
        expected: "9\n",
        hidden: true
      }
    ]
  },

  {
    id: "10",
    no: "10",
    title: "SRTF 最短剩余时间优先",
    category: "调度·必考",
    tags: [
      "调度",
      "SRTF",
      "抢占"
    ],
    level: 4,
    brief: "抢占式 SJF：每个进程到达时可能抢占当前进程。",
    statement: "<p>最短剩余时间优先（SRTF）是 <strong>SJF 的抢占版</strong>。每当有新进程到达时，比较它的剩余服务时间和当前正在跑进程的剩余时间：若新进程更短，则抢占。</p>\n      <p>用事件驱动模拟：每次只推进到「当前进程跑完」或「下一个进程到达」中较早的那个时刻。</p>\n      <p>输出所有进程完成时间之和。</p>",
    params: [
      {
        name: "pid",
        desc: "进程号"
      },
      {
        name: "at",
        desc: "到达时间"
      },
      {
        name: "bt",
        desc: "服务时间"
      }
    ],
    requirements: "<ul><li>实现 <code>int srtf_finish_sum(proc_t p[], int n)</code>。</li>\n      <li>每次推进到下一个事件（当前跑完 or 新到达），不要逐 tick 模拟。</li>\n      <li>被抢占的进程保留剩余时间，下次继续跑。</li></ul>",
    io: {
      input: "第一行 n；接着 n 行 pid at bt",
      output: "一个整数：所有进程完成时间之和"
    },
    header: "typedef struct { int pid, at, bt, remain, finish; } proc_t;\nint srtf_finish_sum(proc_t p[], int n);",
    hint: "事件 = min(当前跑完时刻, 下一个到达时刻)。在到达点检查是否抢占。",
    explanation: "<p>SRTF 的核心是「事件驱动」而不是「逐 tick 模拟」，否则时间大会超时。两个关键时间点：</p>\n      <ul><li>当前进程剩余时间 <code>remain</code> → 它会在 <code>now + remain</code> 跑完</li>\n      <li>下一个未到达进程的 <code>at</code> → 它会在那时到达</li></ul>\n      <p>取两者较小值推进。如果在到达点停下，检查新进程剩余时间是否比当前进程短，是则抢占。</p>",
    starter: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int pid, at, bt, remain, finish; } proc_t;\n\n/* 返回所有进程完成时间之和 */\nint srtf_finish_sum(proc_t p[], int n) {\n    /* TODO: 在这里实现 */\n    return 0;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d %d\", &p[i].pid, &p[i].at, &p[i].bt);\n    printf(\"%d\\n\", srtf_finish_sum(p, n));\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int pid, at, bt, remain, finish, done; } proc_t;\n\nint srtf_finish_sum(proc_t p[], int n) {\n    for (int i = 0; i < n; i++) { p[i].remain = p[i].bt; p[i].done = 0; }\n    int now = p[0].at;\n    for (int i = 1; i < n; i++) if (p[i].at < now) now = p[i].at;\n    int finished = 0, cur = -1;\n    while (finished < n) {\n        int best = -1;\n        for (int i = 0; i < n; i++) {\n            if (p[i].done || p[i].at > now) continue;\n            if (best == -1 || p[i].remain < p[best].remain) best = i;\n        }\n        if (best == -1) {\n            int next = -1;\n            for (int i = 0; i < n; i++)\n                if (!p[i].done && (next == -1 || p[i].at < p[next].at)) next = i;\n            now = p[next].at;\n            continue;\n        }\n        cur = best;\n        int next_event = now + p[cur].remain;\n        for (int i = 0; i < n; i++) {\n            if (p[i].done || p[i].at <= now) continue;\n            if (p[i].at < next_event) next_event = p[i].at;\n        }\n        int elapsed = next_event - now;\n        p[cur].remain -= elapsed;\n        now = next_event;\n        if (p[cur].remain == 0) {\n            p[cur].finish = now;\n            p[cur].done = 1;\n            finished++;\n        }\n    }\n    int sum = 0;\n    for (int i = 0; i < n; i++) sum += p[i].finish;\n    return sum;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d %d\", &p[i].pid, &p[i].at, &p[i].bt);\n    printf(\"%d\\n\", srtf_finish_sum(p, n));\n    return 0;\n}\n",
    tests: [
      {
        name: "样例 1 · 经典抢占",
        input: "3\n1 0 8\n2 1 4\n3 2 2\n",
        expected: "25\n"
      },
      {
        name: "样例 2 · 无抢占=FCFS",
        input: "3\n1 0 5\n2 5 3\n3 8 2\n",
        expected: "23\n"
      },
      {
        name: "边界 · 单进程",
        input: "1\n1 0 7\n",
        expected: "7\n"
      },
      {
        name: "隐藏 · 多轮抢占",
        input: "3\n1 0 10\n2 1 1\n3 2 1\n",
        expected: "17\n",
        hidden: true
      }
    ]
  },

  {
    id: "11",
    no: "11",
    title: "周转时间与带权周转",
    category: "调度·必考",
    tags: [
      "调度",
      "周转时间",
      "FCFS"
    ],
    level: 2,
    brief: "算 FCFS 下平均周转时间和平均带权周转时间。",
    statement: "<p>给定 <code>n</code> 个进程的到达时间 <code>at</code> 和服务时间 <code>bt</code>，用 FCFS 调度（非抢占，按到达顺序），输出：</p>\n      <ul><li>平均周转时间 = (完成时间 - 到达时间) 之和 / n</li>\n      <li>平均带权周转时间 = ((完成时间 - 到达时间) / 服务时间) 之和 / n</li></ul>\n      <p>结果保留两位小数。</p>",
    params: [
      {
        name: "at",
        desc: "到达时间"
      },
      {
        name: "bt",
        desc: "服务时间"
      }
    ],
    requirements: "<ul><li>实现 <code>void fcfs_turnaround(proc_t p[], int n, double *avg_tat, double *avg_wtat)</code>。</li>\n      <li>带权周转用 <code>double</code>，不能用整数除法。</li>\n      <li>按到达时间升序调度，平局按输入顺序。</li></ul>",
    io: {
      input: "第一行 n；接着 n 行 at bt",
      output: "两个浮点数（空格分隔，两位小数）"
    },
    header: "typedef struct { int at, bt, fin; } proc_t;\nvoid fcfs_turnaround(proc_t p[], int n, double *avg_tat, double *avg_wtat);",
    hint: "完成时间 = max(当前时刻, 到达时间) + 服务时间。",
    explanation: "<p>周转时间 = 完成 - 到达；带权周转 = 周转 / 服务。两者是考试最常考的统计指标。</p>\n      <p>FCFS 里关键是处理 CPU 空闲：若上一个进程完成时刻早于下一个进程到达时刻，时钟要跳到下一个到达时刻，否则完成时间会算错。</p>",
    starter: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, fin; } proc_t;\n\n/* 通过指针返回两个平均值 */\nvoid fcfs_turnaround(proc_t p[], int n, double *avg_tat, double *avg_wtat) {\n    /* TODO: 在这里实现 */\n    *avg_tat = 0; *avg_wtat = 0;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d\", &p[i].at, &p[i].bt);\n    double a, b;\n    fcfs_turnaround(p, n, &a, &b);\n    printf(\"%.2f %.2f\\n\", a, b);\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#define MAXN 32\ntypedef struct { int at, bt, fin; } proc_t;\n\nvoid fcfs_turnaround(proc_t p[], int n, double *avg_tat, double *avg_wtat) {\n    int order[MAXN];\n    for (int i = 0; i < n; i++) order[i] = i;\n    for (int i = 0; i < n - 1; i++)\n        for (int j = i + 1; j < n; j++)\n            if (p[order[j]].at < p[order[i]].at) {\n                int t = order[i]; order[i] = order[j]; order[j] = t;\n            }\n    int now = 0;\n    double sum_tat = 0, sum_wtat = 0;\n    for (int k = 0; k < n; k++) {\n        int i = order[k];\n        if (p[i].at > now) now = p[i].at;\n        p[i].fin = now + p[i].bt;\n        int tat = p[i].fin - p[i].at;\n        sum_tat += tat;\n        sum_wtat += (double)tat / p[i].bt;\n        now = p[i].fin;\n    }\n    *avg_tat = sum_tat / n;\n    *avg_wtat = sum_wtat / n;\n}\n\nint main(void) {\n    proc_t p[MAXN];\n    int n, i;\n    if (scanf(\"%d\", &n) != 1) return 0;\n    for (i = 0; i < n; i++) scanf(\"%d %d\", &p[i].at, &p[i].bt);\n    double a, b;\n    fcfs_turnaround(p, n, &a, &b);\n    printf(\"%.2f %.2f\\n\", a, b);\n    return 0;\n}\n",
    tests: [
      {
        name: "样例 1",
        input: "3\n0 5\n1 3\n2 2\n",
        expected: "6.67 2.44\n"
      },
      {
        name: "样例 2 · CPU 空闲",
        input: "2\n5 3\n5 1\n",
        expected: "3.50 2.50\n"
      },
      {
        name: "边界 · 单进程",
        input: "1\n0 7\n",
        expected: "7.00 1.00\n"
      },
      {
        name: "隐藏 · 全部同时到达",
        input: "3\n0 4\n0 3\n0 2\n",
        expected: "6.67 2.61\n",
        hidden: true
      }
    ]
  }
,

  {
    id: "12", no: "12", title: "实现 schedule（Lab2 原版）", category: "调度·必考",
    tags: ["调度", "Lab2 原版", "必考"], level: 3,
    brief: "只写 schedule：选 counter 最大者，全 0 时按 priority 重置后重选。",
    statement: "<p>按你 WSL <code>lab2/arch/riscv/kernel/proc.c</code> 的原版实现 <code>schedule()</code>，<code>do_timer()</code> 与 <code>switch_to()</code> 已给好，只需补全 <code>schedule</code>。</p><p>输入 <code>n</code> 个进程，<code>task[0]</code> 是 idle，<code>state == TASK_RUNNING</code>（宏值为 <strong>0</strong>）表示可运行。<code>priority / counter</code> 是 <code>uint64_t</code>。</p><p>规则：<code>while(1)</code> 内先找 <code>counter</code> 严格大于 0 的最大者并从 <code>i=1</code> 起跳过 idle；找到就 <code>switch_to(next); return;</code>；若所有可运行进程 counter 全为 0，则按 priority 重装填并打印 <code>SET [...]</code>，回到循环开头重选。</p>",
    params: [
      { name: "task[]", desc: "指针数组，task[i] 指向进程实体，task[0] 为 idle" },
      { name: "current", desc: "当前运行进程的指针" },
      { name: "TASK_RUNNING", desc: "WSL lab2/proc.h 定义为 0" }
    ],
    requirements: "<ul><li>用指针数组写法：<code>task_t *next = idle;</code>，成员用 <code>-&gt;</code> 访问。</li><li><code>uint64_t max_counter = 0;</code> 且比较用严格 <code>&gt;</code>（平局保留小 pid，同时排除 counter=0）。</li><li>循环从 <code>i = 1</code> 起，跳过 idle；重置也必须从 1 起。</li><li>重置后要回到循环开头重选，不能直接返回；用 <code>for (round = 0; round &lt; 2; round++)</code> 代替 <code>while(1)</code> 可防 priority 全 0 挂死。</li></ul>",
    io: { input: "第一行 n ticks；接着 n 行 pid priority counter state（state=0 可运行）", output: "每次 switch_to 与 SET 的打印，格式见样例" },
    header: "#include <stdio.h>\n#include <stdint.h>\n\n#define MAXN 8\n#define TASK_RUNNING 0\n\ntypedef struct {\n    int pid;\n    uint64_t priority, counter;\n    int state;                 // TASK_RUNNING(0) 可运行，非 0 不可运行\n} task_t;\n\nstatic task_t pool[MAXN];\nstatic task_t *task[MAXN];     // 指针数组，对齐 Lab2\nstatic task_t *idle, *current;\n\nvoid schedule(void);\nvoid do_timer(void);\n\n/* C 层维护指针与打印；内核里这里调 __switch_to(prev, next) */\nvoid switch_to(task_t *next) {\n    if (current == next) return;\n    printf(\"switch to [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n           next->pid, (unsigned long long)next->priority,\n           (unsigned long long)next->counter);\n    current = next;\n}\nstatic int n;\n",
    hint: "for (int round = 0; round < 2; round++) { uint64_t max_counter = 0; task_t *next = idle; 找最大；找到 switch_to(next); return; 否则全部 counter = priority 并打印 SET; }",
    explanation: "<p>四个采分点都来自 Lab2 原版：<code>max_counter</code> 初值必须是 0（写成 -1 会把 counter=0 的进程选上，重置分支永远进不去）、严格大于、跳过 idle、重置后重选。</p><p>注意状态宏：内核里 <code>TASK_RUNNING</code> 是 <strong>0</strong>；练习平台 05 题的简化题面用 <code>state=1</code> 表示可运行，别把两套约定混在一道题里。详见手册 §1.1 原版、§1.2 改写。</p>",
    starter: "#include <stdio.h>\n#include <stdint.h>\n\n#define MAXN 8\n#define TASK_RUNNING 0\n\ntypedef struct {\n    int pid;\n    uint64_t priority, counter;\n    int state;                 // TASK_RUNNING(0) 可运行，非 0 不可运行\n} task_t;\n\nstatic task_t pool[MAXN];\nstatic task_t *task[MAXN];     // 指针数组，对齐 Lab2\nstatic task_t *idle, *current;\n\nvoid schedule(void);\nvoid do_timer(void);\n\n/* C 层维护指针与打印；内核里这里调 __switch_to(prev, next) */\nvoid switch_to(task_t *next) {\n    if (current == next) return;\n    printf(\"switch to [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n           next->pid, (unsigned long long)next->priority,\n           (unsigned long long)next->counter);\n    current = next;\n}\nstatic int n;\n\n/* 选中新进程：打印 switch to / SET，并更新 current */\nvoid schedule(void) {\n    /* TODO: 按 Lab2 原版实现 */\n}\n\nvoid do_timer(void) {\n    // idle 或已耗尽时间片的线程直接进入调度。\n    if (current == idle || current->counter == 0) {\n        schedule();\n        return;\n    }\n\n    // 先排除零，避免无符号计数器减一后下溢。\n    current->counter--;\n\n    // 仍有时间片时继续执行，否则选择下一个线程。\n    if (current->counter == 0) {\n        schedule();\n    }\n}\n\nint main(void) {\n    int ticks, i;\n    if (scanf(\"%d %d\", &n, &ticks) != 2) return 0;\n    for (i = 0; i < n; i++) {\n        unsigned long long pr, ct;\n        task[i] = &pool[i];\n        if (scanf(\"%d %llu %llu %d\", &task[i]->pid, &pr, &ct,\n                  &task[i]->state) != 4) return 0;\n        task[i]->priority = (uint64_t)pr;\n        task[i]->counter = (uint64_t)ct;\n    }\n    idle = task[0];\n    current = idle;\n    for (i = 0; i < ticks; i++) do_timer();\n    printf(\"\\n\");\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#include <stdint.h>\n\n#define MAXN 8\n#define TASK_RUNNING 0\n\ntypedef struct {\n    int pid;\n    uint64_t priority, counter;\n    int state;                 // TASK_RUNNING(0) 可运行，非 0 不可运行\n} task_t;\n\nstatic task_t pool[MAXN];\nstatic task_t *task[MAXN];     // 指针数组，对齐 Lab2\nstatic task_t *idle, *current;\n\nvoid schedule(void);\nvoid do_timer(void);\n\n/* C 层维护指针与打印；内核里这里调 __switch_to(prev, next) */\nvoid switch_to(task_t *next) {\n    if (current == next) return;\n    printf(\"switch to [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n           next->pid, (unsigned long long)next->priority,\n           (unsigned long long)next->counter);\n    current = next;\n}\nstatic int n;\n\nvoid schedule(void) {\n    for (int round = 0; round < 2; round++) {\n        uint64_t max_counter = 0;\n        task_t *next = idle;\n\n        // 从 1 开始遍历，idle 不参与普通线程竞争。\n        for (int i = 1; i < n; i++) {\n            // 严格大于使相同 counter 时优先保留较小编号。\n            if (task[i]->state == TASK_RUNNING\n                && task[i]->counter > max_counter) {\n                max_counter = task[i]->counter;\n                next = task[i];\n            }\n        }\n\n        // 找到拥有正时间片的线程后，执行切换并结束调度。\n        if (max_counter > 0) {\n            switch_to(next);\n            return;\n        }\n\n        // 所有可运行线程时间片均为零，开始新一轮分配。\n        for (int i = 1; i < n; i++) {\n            if (task[i]->state == TASK_RUNNING) {\n                task[i]->counter = task[i]->priority;\n                printf(\"SET [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n                       task[i]->pid,\n                       (unsigned long long)task[i]->priority,\n                       (unsigned long long)task[i]->counter);\n            }\n        }\n        // 重置后回到循环开头重新选择；round < 2 防 priority 全 0 死循环。\n    }\n}\n\nvoid do_timer(void) {\n    // idle 或已耗尽时间片的线程直接进入调度。\n    if (current == idle || current->counter == 0) {\n        schedule();\n        return;\n    }\n\n    // 先排除零，避免无符号计数器减一后下溢。\n    current->counter--;\n\n    // 仍有时间片时继续执行，否则选择下一个线程。\n    if (current->counter == 0) {\n        schedule();\n    }\n}\n\nint main(void) {\n    int ticks, i;\n    if (scanf(\"%d %d\", &n, &ticks) != 2) return 0;\n    for (i = 0; i < n; i++) {\n        unsigned long long pr, ct;\n        task[i] = &pool[i];\n        if (scanf(\"%d %llu %llu %d\", &task[i]->pid, &pr, &ct,\n                  &task[i]->state) != 4) return 0;\n        task[i]->priority = (uint64_t)pr;\n        task[i]->counter = (uint64_t)ct;\n    }\n    idle = task[0];\n    current = idle;\n    for (i = 0; i < ticks; i++) do_timer();\n    printf(\"\\n\");\n    return 0;\n}\n",
    tests: [
          {
                "name": "样例 1 · 含重置轮",
                "input": "4 8\n0 0 0 0\n1 2 2 0\n2 1 1 0\n3 3 3 0\n",
                "expected": "switch to [PID = 3 PRIORITY = 3 COUNTER = 3]\nswitch to [PID = 1 PRIORITY = 2 COUNTER = 2]\nswitch to [PID = 2 PRIORITY = 1 COUNTER = 1]\nSET [PID = 1 PRIORITY = 2 COUNTER = 2]\nSET [PID = 2 PRIORITY = 1 COUNTER = 1]\nSET [PID = 3 PRIORITY = 3 COUNTER = 3]\nswitch to [PID = 3 PRIORITY = 3 COUNTER = 3]\n\n",
                "hidden": false
          },
          {
                "name": "样例 2 · 平局取小 pid",
                "input": "3 1\n0 0 0 0\n1 4 2 0\n2 4 2 0\n",
                "expected": "switch to [PID = 1 PRIORITY = 4 COUNTER = 2]\n\n",
                "hidden": false
          },
          {
                "name": "样例 3 · 跳过不可运行",
                "input": "3 2\n0 0 0 0\n1 9 9 1\n2 2 2 0\n",
                "expected": "switch to [PID = 2 PRIORITY = 2 COUNTER = 2]\n\n",
                "hidden": false
          },
          {
                "name": "隐藏 · priority 全 0 不挂死",
                "input": "2 1\n0 0 0 0\n1 0 0 0\n",
                "expected": "SET [PID = 1 PRIORITY = 0 COUNTER = 0]\nSET [PID = 1 PRIORITY = 0 COUNTER = 0]\n\n",
                "hidden": true
          }
    ]
  },

  {
    id: "13", no: "13", title: "实现 do_timer（Lab2 原版）", category: "调度·必考",
    tags: ["调度", "Lab2 原版", "必考"], level: 3,
    brief: "只写 do_timer：处理 idle、counter 减一与归零调度，防止 uint64_t 下溢。",
    statement: "<p>按你 WSL <code>lab2/arch/riscv/kernel/proc.c</code> 的原版实现 <code>do_timer()</code>，<code>schedule()</code> 与 <code>switch_to()</code> 已给好，只需补全 <code>do_timer</code>。</p><p>每次时钟中断：<code>current == idle</code> 或 <code>current-&gt;counter == 0</code> 时立即调用 <code>schedule()</code> 并返回；否则 <code>current-&gt;counter--</code>，若减到 0 再调用 <code>schedule()</code>。</p>",
    params: [
      { name: "task[]", desc: "指针数组，task[i] 指向进程实体，task[0] 为 idle" },
      { name: "current", desc: "当前运行进程的指针" },
      { name: "TASK_RUNNING", desc: "WSL lab2/proc.h 定义为 0" }
    ],
    requirements: "<ul><li><code>current</code> 是指针，判 idle 必须写 <code>current == idle</code>（比地址），写成 <code>current == 0</code> 永远为假。</li><li><code>counter</code> 是 <code>uint64_t</code>：必须先排除 0 再减一，否则下溢成 <code>18446744073709551615</code>。</li><li>两个调用 <code>schedule()</code> 的分支都要有，且第一个分支调用后必须 <code>return</code>，避免重复扣时间片。</li></ul>",
    io: { input: "第一行 n ticks；接着 n 行 pid priority counter state（state=0 可运行）", output: "每次 switch_to 与 SET 的打印，格式见样例" },
    header: "#include <stdio.h>\n#include <stdint.h>\n\n#define MAXN 8\n#define TASK_RUNNING 0\n\ntypedef struct {\n    int pid;\n    uint64_t priority, counter;\n    int state;                 // TASK_RUNNING(0) 可运行，非 0 不可运行\n} task_t;\n\nstatic task_t pool[MAXN];\nstatic task_t *task[MAXN];     // 指针数组，对齐 Lab2\nstatic task_t *idle, *current;\n\nvoid schedule(void);\nvoid do_timer(void);\n\n/* C 层维护指针与打印；内核里这里调 __switch_to(prev, next) */\nvoid switch_to(task_t *next) {\n    if (current == next) return;\n    printf(\"switch to [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n           next->pid, (unsigned long long)next->priority,\n           (unsigned long long)next->counter);\n    current = next;\n}\nstatic int n;\n",
    hint: "if (current == idle || current->counter == 0) { schedule(); return; } current->counter--; if (current->counter == 0) schedule();",
    explanation: "<p><code>do_timer</code> 只有十几行，但三个边界全在老师的 checklist 上：空指针/地址判断（idle）、无符号下溢、锁/分支配对（return 不能少）。</p><p>它和 <code>schedule</code> 的配合关系见手册 §1.1 原版；若想两函数一起练，做第 05 题「模拟 do_timer + schedule」。</p>",
    starter: "#include <stdio.h>\n#include <stdint.h>\n\n#define MAXN 8\n#define TASK_RUNNING 0\n\ntypedef struct {\n    int pid;\n    uint64_t priority, counter;\n    int state;                 // TASK_RUNNING(0) 可运行，非 0 不可运行\n} task_t;\n\nstatic task_t pool[MAXN];\nstatic task_t *task[MAXN];     // 指针数组，对齐 Lab2\nstatic task_t *idle, *current;\n\nvoid schedule(void);\nvoid do_timer(void);\n\n/* C 层维护指针与打印；内核里这里调 __switch_to(prev, next) */\nvoid switch_to(task_t *next) {\n    if (current == next) return;\n    printf(\"switch to [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n           next->pid, (unsigned long long)next->priority,\n           (unsigned long long)next->counter);\n    current = next;\n}\nstatic int n;\n\nvoid schedule(void) {\n    for (int round = 0; round < 2; round++) {\n        uint64_t max_counter = 0;\n        task_t *next = idle;\n\n        // 从 1 开始遍历，idle 不参与普通线程竞争。\n        for (int i = 1; i < n; i++) {\n            // 严格大于使相同 counter 时优先保留较小编号。\n            if (task[i]->state == TASK_RUNNING\n                && task[i]->counter > max_counter) {\n                max_counter = task[i]->counter;\n                next = task[i];\n            }\n        }\n\n        // 找到拥有正时间片的线程后，执行切换并结束调度。\n        if (max_counter > 0) {\n            switch_to(next);\n            return;\n        }\n\n        // 所有可运行线程时间片均为零，开始新一轮分配。\n        for (int i = 1; i < n; i++) {\n            if (task[i]->state == TASK_RUNNING) {\n                task[i]->counter = task[i]->priority;\n                printf(\"SET [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n                       task[i]->pid,\n                       (unsigned long long)task[i]->priority,\n                       (unsigned long long)task[i]->counter);\n            }\n        }\n        // 重置后回到循环开头重新选择；round < 2 防 priority 全 0 死循环。\n    }\n}\n\n/* 每次时钟中断调用：消耗 counter 并判断是否调度 */\nvoid do_timer(void) {\n    /* TODO: 按 Lab2 原版实现 */\n}\n\nint main(void) {\n    int ticks, i;\n    if (scanf(\"%d %d\", &n, &ticks) != 2) return 0;\n    for (i = 0; i < n; i++) {\n        unsigned long long pr, ct;\n        task[i] = &pool[i];\n        if (scanf(\"%d %llu %llu %d\", &task[i]->pid, &pr, &ct,\n                  &task[i]->state) != 4) return 0;\n        task[i]->priority = (uint64_t)pr;\n        task[i]->counter = (uint64_t)ct;\n    }\n    idle = task[0];\n    current = idle;\n    for (i = 0; i < ticks; i++) do_timer();\n    printf(\"\\n\");\n    return 0;\n}\n",
    solution: "#include <stdio.h>\n#include <stdint.h>\n\n#define MAXN 8\n#define TASK_RUNNING 0\n\ntypedef struct {\n    int pid;\n    uint64_t priority, counter;\n    int state;                 // TASK_RUNNING(0) 可运行，非 0 不可运行\n} task_t;\n\nstatic task_t pool[MAXN];\nstatic task_t *task[MAXN];     // 指针数组，对齐 Lab2\nstatic task_t *idle, *current;\n\nvoid schedule(void);\nvoid do_timer(void);\n\n/* C 层维护指针与打印；内核里这里调 __switch_to(prev, next) */\nvoid switch_to(task_t *next) {\n    if (current == next) return;\n    printf(\"switch to [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n           next->pid, (unsigned long long)next->priority,\n           (unsigned long long)next->counter);\n    current = next;\n}\nstatic int n;\n\nvoid schedule(void) {\n    for (int round = 0; round < 2; round++) {\n        uint64_t max_counter = 0;\n        task_t *next = idle;\n\n        // 从 1 开始遍历，idle 不参与普通线程竞争。\n        for (int i = 1; i < n; i++) {\n            // 严格大于使相同 counter 时优先保留较小编号。\n            if (task[i]->state == TASK_RUNNING\n                && task[i]->counter > max_counter) {\n                max_counter = task[i]->counter;\n                next = task[i];\n            }\n        }\n\n        // 找到拥有正时间片的线程后，执行切换并结束调度。\n        if (max_counter > 0) {\n            switch_to(next);\n            return;\n        }\n\n        // 所有可运行线程时间片均为零，开始新一轮分配。\n        for (int i = 1; i < n; i++) {\n            if (task[i]->state == TASK_RUNNING) {\n                task[i]->counter = task[i]->priority;\n                printf(\"SET [PID = %d PRIORITY = %llu COUNTER = %llu]\\n\",\n                       task[i]->pid,\n                       (unsigned long long)task[i]->priority,\n                       (unsigned long long)task[i]->counter);\n            }\n        }\n        // 重置后回到循环开头重新选择；round < 2 防 priority 全 0 死循环。\n    }\n}\n\nvoid do_timer(void) {\n    // idle 或已耗尽时间片的线程直接进入调度。\n    if (current == idle || current->counter == 0) {\n        schedule();\n        return;\n    }\n\n    // 先排除零，避免无符号计数器减一后下溢。\n    current->counter--;\n\n    // 仍有时间片时继续执行，否则选择下一个线程。\n    if (current->counter == 0) {\n        schedule();\n    }\n}\n\nint main(void) {\n    int ticks, i;\n    if (scanf(\"%d %d\", &n, &ticks) != 2) return 0;\n    for (i = 0; i < n; i++) {\n        unsigned long long pr, ct;\n        task[i] = &pool[i];\n        if (scanf(\"%d %llu %llu %d\", &task[i]->pid, &pr, &ct,\n                  &task[i]->state) != 4) return 0;\n        task[i]->priority = (uint64_t)pr;\n        task[i]->counter = (uint64_t)ct;\n    }\n    idle = task[0];\n    current = idle;\n    for (i = 0; i < ticks; i++) do_timer();\n    printf(\"\\n\");\n    return 0;\n}\n",
    tests: [
          {
                "name": "样例 1 · 完整时钟中断序列",
                "input": "4 8\n0 0 0 0\n1 2 2 0\n2 1 1 0\n3 3 3 0\n",
                "expected": "switch to [PID = 3 PRIORITY = 3 COUNTER = 3]\nswitch to [PID = 1 PRIORITY = 2 COUNTER = 2]\nswitch to [PID = 2 PRIORITY = 1 COUNTER = 1]\nSET [PID = 1 PRIORITY = 2 COUNTER = 2]\nSET [PID = 2 PRIORITY = 1 COUNTER = 1]\nSET [PID = 3 PRIORITY = 3 COUNTER = 3]\nswitch to [PID = 3 PRIORITY = 3 COUNTER = 3]\n\n",
                "hidden": false
          },
          {
                "name": "样例 2 · counter 归零触发重置",
                "input": "2 3\n0 0 0 0\n1 5 1 0\n",
                "expected": "switch to [PID = 1 PRIORITY = 5 COUNTER = 1]\nSET [PID = 1 PRIORITY = 5 COUNTER = 5]\n\n",
                "hidden": false
          },
          {
                "name": "样例 3 · counter 未归零不调度",
                "input": "3 2\n0 0 0 0\n1 4 4 0\n2 2 2 0\n",
                "expected": "switch to [PID = 1 PRIORITY = 4 COUNTER = 4]\n\n",
                "hidden": false
          },
          {
                "name": "隐藏 · 初始 counter 为 0 不减成下溢",
                "input": "3 1\n0 0 0 0\n1 2 0 0\n2 3 3 0\n",
                "expected": "switch to [PID = 2 PRIORITY = 3 COUNTER = 3]\n\n",
                "hidden": true
          }
    ]
  }
];

if (typeof module !== "undefined") module.exports = PROBLEMS;
