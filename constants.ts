import { CourseTopic, FileNode } from "./types";

export const INITIAL_FILES: FileNode[] = [
  {
    id: 'root',
    name: 'Project',
    content: '',
    language: 'plaintext',
    isFolder: true,
    children: [
      {
        id: 'main_py',
        name: 'main.py',
        content: `# Welcome to PyCoach IDE\n# Click 'Run' to execute code\n\ndef greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("Python Learner"))\n`,
        language: 'python',
        isFolder: false,
      },
      {
        id: 'utils_py',
        name: 'utils.py',
        content: `def add(a, b):\n    return a + b\n`,
        language: 'python',
        isFolder: false,
      }
    ]
  }
];

export const PYTHON_COURSE: CourseTopic[] = [
  {
    id: 'intro',
    title: '1. Introduction to Python',
    description: 'Learn what Python is and how to print your first message.',
    level: 'Beginner',
    isCompleted: false,
    content: 'Python is a high-level, interpreted programming language known for its easy readability. The `print()` function is used to output text to the console.',
    exampleCode: 'print("Hello, World!")',
    additionalExamples: [
      {
        title: "Basic Math",
        description: "Python can act like a calculator.",
        code: "print(5 + 3)\nprint(10 * 2)\nprint(20 / 4)"
      },
      {
        title: "Multiple Arguments",
        description: "You can print multiple things at once separated by commas.",
        code: 'print("The answer is:", 42)'
      }
    ],
    furtherReading: [
      { title: "Python.org - About Python", url: "https://www.python.org/about/" },
      { title: "W3Schools - Python Intro", url: "https://www.w3schools.com/python/python_intro.asp" }
    ]
  },
  {
    id: 'vars',
    title: '2. Variables & Data Types',
    description: 'Understanding how to store data.',
    level: 'Beginner',
    isCompleted: false,
    content: 'Variables are containers for storing data values. Python has no command for declaring a variable; it is created the moment you first assign a value to it.',
    exampleCode: 'x = 5\ny = "John"\nprint(x)\nprint(y)',
    additionalExamples: [
      {
        title: "Type Checking",
        description: "Use type() to check the data type of a variable.",
        code: 'x = 5\ny = "Hello"\nz = 3.14\nprint(type(x))\nprint(type(y))\nprint(type(z))'
      },
      {
        title: "String Concatenation",
        description: "Combine strings using the + operator.",
        code: 'first_name = "Jane"\nlast_name = "Doe"\nfull_name = first_name + " " + last_name\nprint(full_name)'
      }
    ],
    furtherReading: [
      { title: "Real Python - Variables", url: "https://realpython.com/python-variables/" }
    ]
  },
  {
    id: 'loops',
    title: '3. Python Loops',
    description: 'Repeating code blocks using for and while loops.',
    level: 'Beginner',
    isCompleted: false,
    content: 'Loops allow you to iterate over a sequence (list, tuple, dictionary, set, or string).',
    exampleCode: 'fruits = ["apple", "banana", "cherry"]\nfor x in fruits:\n  print(x)',
    additionalExamples: [
      {
        title: "While Loop",
        description: "Runs as long as a condition is true.",
        code: 'i = 1\nwhile i < 6:\n  print(i)\n  i += 1'
      },
      {
        title: "Range Function",
        description: "Loop through a set of code a specified number of times.",
        code: 'for i in range(5):\n  print("Iteration", i)'
      }
    ],
    furtherReading: [
      { title: "Programiz - Python Flow Control", url: "https://www.programiz.com/python-programming/for-loop" }
    ]
  },
  {
    id: 'functions',
    title: '4. Functions',
    description: 'Creating reusable blocks of code.',
    level: 'Intermediate',
    isCompleted: false,
    content: 'A function is a block of code which only runs when it is called. You can pass data, known as parameters, into a function.',
    exampleCode: 'def my_function(fname):\n  print(fname + " Refsnes")\n\nmy_function("Emil")',
    additionalExamples: [
      {
        title: "Return Values",
        description: "Functions can return data using the return statement.",
        code: 'def square(x):\n  return x * x\n\nprint(square(4))\nprint(square(5))'
      },
      {
        title: "Default Arguments",
        description: "You can define a default value for a parameter.",
        code: 'def greet(name="Stranger"):\n  print("Hello, " + name)\n\ngreet("Alice")\ngreet()'
      }
    ],
    furtherReading: [
      { title: "W3Schools - Python Functions", url: "https://www.w3schools.com/python/python_functions.asp" }
    ]
  },
  {
    id: 'classes',
    title: '5. OOP (Classes)',
    description: 'Object-Oriented Programming concepts.',
    level: 'Advanced',
    isCompleted: false,
    content: 'Python is an object oriented programming language. Almost everything in Python is an object, with its own properties and methods.',
    exampleCode: 'class Person:\n  def __init__(self, name, age):\n    self.name = name\n    self.age = age\n\np1 = Person("John", 36)\nprint(p1.name)',
    additionalExamples: [
      {
        title: "Methods",
        description: "Objects can also contain methods. Methods in objects are functions that belong to the object.",
        code: 'class Dog:\n  def __init__(self, name):\n    self.name = name\n\n  def bark(self):\n    print(self.name + " says Woof!")\n\nd = Dog("Buddy")\nd.bark()'
      }
    ],
    furtherReading: [
      { title: "Real Python - OOP", url: "https://realpython.com/python3-object-oriented-programming/" }
    ]
  }
];