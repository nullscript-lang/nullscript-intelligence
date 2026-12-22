export interface KeywordMapping {
  nullscript: string;
  javascript: string;
  category: KeywordCategory;
  description: string;
  hint: string;
  syntax: string;
  example: string;
}

export enum KeywordCategory {
  CONTROL_FLOW = "Control Flow",
  VARIABLES = "Variables & Declarations",
  FUNCTIONS = "Functions & Methods",
  OPERATORS = "Operators",
  CONSOLE = "Console Methods",
  BOOLEAN = "Boolean Values",
  MODULES = "Modules & Imports",
  ERROR_HANDLING = "Error Handling",
  OBJECT_ORIENTED = "Object-Oriented",
  ASYNC = "Async/Await",
  UTILITY = "Utility",
}
