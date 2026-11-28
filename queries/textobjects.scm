(machine_declaration body: (machine_body) @class.inside) @class.around
(state_declaration body: (state_body) @function.inside) @function.around
(comment) @comment.inside
(comment)+ @comment.around
