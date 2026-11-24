export class TrailFrontier<T extends { readonly priority: number }> {
  private readonly nodes: T[] = []

  push(node: T) {
    let index = this.nodes.length
    this.nodes.push(node)
    while (index > 0) {
      const parent = (index - 1) >> 1
      if (this.nodes[parent].priority <= node.priority) break
      this.nodes[index] = this.nodes[parent]
      index = parent
    }
    this.nodes[index] = node
  }

  pop() {
    const first = this.nodes[0]
    const last = this.nodes.pop()
    if (!this.nodes.length || !last) return first
    let index = 0
    while (index * 2 + 1 < this.nodes.length) {
      const left = index * 2 + 1, right = left + 1
      const best = right < this.nodes.length && this.nodes[right].priority < this.nodes[left].priority ? right : left
      if (this.nodes[best].priority >= last.priority) break
      this.nodes[index] = this.nodes[best]
      index = best
    }
    this.nodes[index] = last
    return first
  }
}
