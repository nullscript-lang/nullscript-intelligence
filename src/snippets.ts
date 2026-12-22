export const KEYWORD_SNIPPETS: Record<string, string> = {
  func: "func ${1:functionName}(${2:params}) {\n\t$0\n}",
  incase: "incase (${1:condition}) {\n\t$0\n}",
  foreach: "foreach (constant ${1:item} outof ${2:items}) {\n\t$0\n}",
  whilst: "whilst (${1:condition}) {\n\t$0\n}",
  switchon:
    "switchon (${1:value}) {\n\tcase ${2:option}:\n\t\t$0\n\t\tbreakout;\n\tbydefault:\n}",
  constant: "constant ${1:name} = ${2:value};",
  let: "let ${1:name} = ${2:value};",
  exporting: "exporting { ${1:names} };",
  importing: "importing { ${1:names} } from \"${2:module}\";",
  trythis:
    "trythis {\n\t$0\n} catchit (${1:error}) {\n\tterminal.error(${1:error});\n}",
  classdef:
    "classdef ${1:ClassName} {\n\tconstruct(${2:params}) {\n\t\t$0\n\t}\n}",
  asyncly: "asyncly func ${1:functionName}(${2:params}) {\n\t$0\n}",
};

export const PATTERN_SNIPPETS = [
  {
    label: "observer-pattern",
    detail: "Observer Design Pattern",
    documentation: "A class that notifies its observers",
    insertText:
      "classdef ${1:Subject} {\n\tobservers = [];\n\n\taddObserver(observer) {\n\t\tthisone.observers.push(observer);\n\t}\n\n\tnotifyObservers(data) {\n\t\tthisone.observers.forEach((observer) => observer.update(data));\n\t}\n}",
  },
  {
    label: "api-handler",
    detail: "API Request Handler",
    documentation: "A request handler with error handling",
    insertText:
      "asyncly func ${1:handleRequest}(request, response) {\n\ttrythis {\n\t\tconstant data = awaiting ${2:processRequest}(request);\n\t\tresponse.status(200).json({ success: truthy, data });\n\t} catchit (error) {\n\t\tterminal.error(\"API error:\", error);\n\t\tresponse.status(500).json({ success: falsy, error: \"Internal server error\" });\n\t}\n}",
  },
  {
    label: "event-handler",
    detail: "Event Handler Class",
    documentation: "A class with on, off, and emit methods",
    insertText:
      "classdef ${1:EventHandler} {\n\tlisteners = anew Map();\n\n\ton(event, callback) {\n\t\tconstant callbacks = thisone.listeners.get(event) ?? [];\n\t\tthisone.listeners.set(event, [...callbacks, callback]);\n\t}\n\n\toff(event, callback) {\n\t\tconstant callbacks = thisone.listeners.get(event) ?? [];\n\t\tthisone.listeners.set(event, callbacks.filter((entry) => entry notequals callback));\n\t}\n\n\temit(event, data) {\n\t\t(thisone.listeners.get(event) ?? []).forEach((callback) => callback(data));\n\t}\n}",
  },
];
