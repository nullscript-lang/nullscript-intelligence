export const KEYWORD_SNIPPETS: Record<string, string> = {
  run: "run ${1:functionName}(${2:params}) {\n\t$0\n}",
  whatever: "whatever (${1:condition}) {\n\t$0\n}",
  since: "since (let ${1:i} = 0; ${1:i} less ${2:length}; ${1:i}++) {\n\t$0\n}",
  when: "when (${1:condition}) {\n\t$0\n}",
  fixed: "fixed ${1:name} = ${2:value};",
  let: "let ${1:name} = ${2:value};",
  share: "share { ${1:exports} };",
  use: "use { ${1:imports} } from '${2:module}';",
  test: "test {\n\t$0\n} grab (${1:error}) {\n\tspeak.scream(${1:error});\n}",
  model:
    "model ${1:ClassName} {\n\trun __init__(${2:params}) {\n\t\t$0\n\t}\n}",
  later: "later (${1:params}) => {\n\t$0\n}",
};

export const PATTERN_SNIPPETS = [
  {
    label: "observer-pattern",
    detail: "Observer Design Pattern",
    documentation: "Creates a complete Observer pattern implementation",
    insertText:
      "model ${1:Subject} {\n\trun __init__() {\n\t\tself.observers = [];\n\t}\n\n\trun addObserver(observer) {\n\t\tself.observers.push(observer);\n\t}\n\n\trun notifyObservers(data) {\n\t\tself.observers.forEach((observer) => observer.update(data));\n\t}\n}",
  },
  {
    label: "api-handler",
    detail: "API Request Handler",
    documentation: "Creates a complete API request handler with error handling",
    insertText:
      "run later ${1:handleRequest}(request, response) {\n\ttest {\n\t\tfixed data = hold ${2:processRequest}(request);\n\t\tresponse.status(200).json({ success: yes, data });\n\t} grab (error) {\n\t\tspeak.scream('API error:', error);\n\t\tresponse.status(500).json({ success: no, error: 'Internal server error' });\n\t}\n}",
  },
  {
    label: "event-handler",
    detail: "Event Handler Class",
    documentation: "Creates a complete event handler with on/off/emit methods",
    insertText:
      "model ${1:EventHandler} {\n\trun __init__() {\n\t\tself.listeners = fresh dict();\n\t}\n\n\trun on(event, callback) {\n\t\twhatever (not self.listeners.has(event)) {\n\t\t\tself.listeners.set(event, []);\n\t\t}\n\t\tself.listeners.get(event).push(callback);\n\t}\n\n\trun off(event, callback) {\n\t\tfixed callbacks = self.listeners.get(event) ?? [];\n\t\tself.listeners.set(event, callbacks.filter((entry) => entry isnt callback));\n\t}\n\n\trun emit(event, data) {\n\t\t(self.listeners.get(event) ?? []).forEach((callback) => callback(data));\n\t}\n}",
  },
];
