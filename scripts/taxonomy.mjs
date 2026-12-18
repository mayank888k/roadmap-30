// Our own display taxonomy for the DSA track. The problem sequence and problem
// names follow the source sheet; modules, topic names, ids and wording are ours.

export const MODULES = [
  { key: 'Beginner Problems', id: 'foundations', name: 'DSA Foundations', description: 'Programming fundamentals, pattern logic, basic maths, arrays, hashing, strings and recursion — the on-ramp.' },
  { key: 'Sorting', id: 'sorting', name: 'Sorting', description: 'Classic sorting algorithms, implemented and compared.' },
  { key: 'Arrays', id: 'arrays', name: 'Arrays', description: 'Index work, rotations, prefix/suffix ideas and subarray reasoning.' },
  { key: 'Hashing', id: 'hashing', name: 'Hashing', description: 'Frequency maps, prefix sums and hashed lookups.' },
  { key: 'Binary Search', id: 'binary-search', name: 'Binary Search', description: 'Shrinking the search space: bounds, rotated arrays and search on answers.' },
  { key: 'Strings (Basic and Medium)', id: 'strings', name: 'Strings', description: 'Parentheses, conversions and substring patterns.' },
  { key: 'Recursion', id: 'recursion', name: 'Recursion & Backtracking', description: 'Recursive thinking, subsequences and backtracking search.' },
  { key: 'Linked-List', id: 'linked-list', name: 'Linked Lists', description: 'Singly, doubly and hard pointer problems.' },
  { key: 'Bit Manipulation', id: 'bit-manipulation', name: 'Bit Manipulation', description: 'Bit tricks, XOR, masks and subsets.' },
  { key: 'Greedy Algorithms', id: 'greedy', name: 'Greedy', description: 'Exchange arguments, scheduling and interval choices.' },
  { key: 'Sliding Window / 2 Pointer', id: 'sliding-window', name: 'Sliding Window & Two Pointers', description: 'Window invariants and two-pointer scans.' },
  { key: 'Stack / Queues', id: 'stacks-queues', name: 'Stacks & Queues', description: 'Implementation, conversions, monotonic stacks and design.' },
  { key: 'Binary Trees', id: 'binary-trees', name: 'Binary Trees', description: 'Traversals, views, LCA and construction.' },
  { key: 'Binary Search Trees', id: 'bst', name: 'Binary Search Trees', description: 'BST invariants, search and validation.' },
  { key: 'Heaps', id: 'heaps', name: 'Heaps & Priority Queues', description: 'Heap internals and top-k / streaming problems.' },
  { key: 'Graphs', id: 'graphs', name: 'Graphs', description: 'Traversals, cycles, shortest paths, MST and advanced graph algorithms.' },
  { key: 'Dynamic Programming', id: 'dp', name: 'Dynamic Programming', description: '1D/2D DP, subsequences, stocks, strings and interval DP.' },
  { key: 'Tries', id: 'tries', name: 'Tries', description: 'Prefix trees and bitwise tries.' },
  { key: 'Strings (Advanced Algo)', id: 'advanced-strings', name: 'Advanced String Algorithms', description: 'KMP, Z-function, rolling hashes and related problems.' },
  { key: 'Maths', id: 'number-theory', name: 'Number Theory & Maths', description: 'Sieve and prime counting.' },
];

/** `${a2z module} > ${a2z subcategory}` → our topic title */
export const TOPIC_TITLES = {
  'Beginner Problems > Fundamentals of Programming': 'How programs work',
  'Beginner Problems > Language Basics': 'Language toolkits',
  'Beginner Problems > Logic Building (Patterns)': 'Logic building foundations',
  'Beginner Problems > Patterns': 'Pattern printing',
  'Beginner Problems > Time Complexity': 'Complexity analysis',
  'Beginner Problems > Standard Libraries & Collections': 'Standard libraries',
  'Beginner Problems > Concept Basics': 'Core concepts',
  'Beginner Problems > Basic Maths': 'Basic number problems',
  'Beginner Problems > Basic Arrays': 'Array basics',
  'Beginner Problems > Basic Hashing': 'Hashing basics',
  'Beginner Problems > Basic Strings': 'String basics',
  'Beginner Problems > Basic Recursion': 'Recursion basics',

  'Sorting > Algorithms': 'Sorting algorithms',

  'Arrays > Fundamentals': 'Array basics & in-place moves',
  'Arrays > Logic Building': 'Array logic building',
  'Arrays > FAQs(Medium)': 'Array patterns — medium',
  'Arrays > FAQs(Hard)': 'Array patterns — hard',

  'Hashing > Theory': 'Hashing theory',
  'Hashing > FAQs': 'Hashing patterns',

  'Binary Search > Fundamentals': 'Bounds & first steps',
  'Binary Search > Logic Building': 'Searching rotated & sorted arrays',
  'Binary Search > On answers': 'Binary search on answers',
  'Binary Search > FAQs': 'Binary search patterns',
  'Binary Search > 2D Arrays': 'Binary search in matrices',

  'Strings (Basic and Medium) > Parentheses': 'Parentheses & nesting',
  'Strings (Basic and Medium) > String Conversions': 'String conversions',
  'Strings (Basic and Medium) > Substring Problems': 'Substring problems',

  'Recursion > Implementation Problems': 'Recursive implementation',
  'Recursion > Subsequence Pattern Problems': 'Subsequences',
  'Recursion > FAQs (Medium)': 'Recursion patterns — medium',
  'Recursion > Hard': 'Recursion — hard',
  'Recursion > FAQs (Hard)': 'Backtracking — hard',

  'Linked-List > Fundamentals (Single LL)': 'Singly linked list',
  'Linked-List > Fundamentals (Doubly LL)': 'Doubly linked list',
  'Linked-List > Logic Building': 'List logic building',
  'Linked-List > FAQs (Medium)': 'List patterns — medium',
  'Linked-List > FAQs (Hard)': 'List patterns — hard',
  'Linked-List > FAQS (DLL)': 'Doubly linked list patterns',

  'Bit Manipulation > Theory': 'Bit theory',
  'Bit Manipulation > Bit Fundamentals': 'Bit fundamentals',
  'Bit Manipulation > Problems': 'Bit patterns',

  'Greedy Algorithms > Easy': 'Greedy warm-up',
  'Greedy Algorithms > Scheduling and Interval Problems': 'Scheduling & intervals',
  'Greedy Algorithms > Hard': 'Greedy — hard',

  'Sliding Window / 2 Pointer > Pattern and Template': 'Window template',
  'Sliding Window / 2 Pointer > Constant Window': 'Fixed-size window',
  'Sliding Window / 2 Pointer > Longest and Smallest Window Problems': 'Variable-size windows',
  'Sliding Window / 2 Pointer > Counting Subarrays / Substrings Problems': 'Counting windows',

  'Stack / Queues > Implementation': 'Implementing stacks & queues',
  'Stack / Queues > Prefix, Infix and Postfix Conversions': 'Expression conversions',
  'Stack / Queues > Monotonic Stack': 'Monotonic stacks',
  'Stack / Queues > FAQs': 'Stack & queue patterns',

  'Binary Trees > Theory/Traversals': 'Traversals',
  'Binary Trees > Medium Problems': 'Tree patterns — medium',
  'Binary Trees > FAQs': 'Tree patterns — hard',
  'Binary Trees > Construction Problems': 'Building trees',
  'Binary Trees > Traversal in Constant Space': 'O(1)-space traversals',

  'Binary Search Trees > Theory and Basics': 'BST fundamentals',
  'Binary Search Trees > Medium': 'BST patterns',
  'Binary Search Trees > FAQs': 'BST — hard',

  'Heaps > Theory and Implementation': 'Heap internals',
  'Heaps > FAQs': 'Heap patterns',

  'Graphs > Theory and traversals': 'Graph basics & traversals',
  'Graphs > Traversal Problems': 'Traversal problems',
  'Graphs > Cycles': 'Cycles & topological sort',
  'Graphs > Hard Problems': 'Graph patterns — medium',
  'Graphs > Shortest Path Algorithms': 'Shortest paths',
  'Graphs > Minimum Spanning Tree': 'Minimum spanning tree & DSU',
  'Graphs > Hard Problems II': 'Graph patterns — hard',
  'Graphs > Additional Algorithms': 'Advanced graph algorithms',

  'Dynamic Programming > Introduction': 'DP introduction',
  'Dynamic Programming > 1D DP': '1D DP',
  'Dynamic Programming > 2D DP': '2D DP',
  'Dynamic Programming > DP on grids': 'Grid paths',
  'Dynamic Programming > DP on stocks': 'Stock trading DP',
  'Dynamic Programming > DP on subsequences': 'Subsequence DP',
  'Dynamic Programming > LIS': 'Longest increasing subsequence',
  'Dynamic Programming > DP on strings': 'String DP',
  'Dynamic Programming > MCM DP': 'Interval & partition DP',

  'Tries > Theory': 'Trie internals',
  'Tries > Problems': 'Trie patterns',

  'Strings (Advanced Algo) > Medium Problems': 'String algorithms — medium',
  'Strings (Advanced Algo) > Advanced Problems (Less asked)': 'Advanced string problems',

  'Maths > Sieve of Eratosthenes': 'Sieve & prime counting',
};

export const MODULE_BY_KEY = Object.fromEntries(MODULES.map((m, i) => [m.key, { ...m, order: i + 1 }]));
