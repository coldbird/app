current_file = None
uncov = {}

with open('/Users/soni/work/elitale/coldbirds-app/coverage/lcov.info') as f:
    for line in f:
        line = line.strip()
        if line.startswith('SF:'):
            fname = line[3:]
            if 'admin-connection-test-card' in fname or 'admin-credentials' in fname:
                current_file = fname
                uncov[fname] = {'b': [], 'fn': []}
            else:
                current_file = None
        elif current_file and line.startswith('BRDA:'):
            parts = line[5:].split(',')
            if parts[3] == '0':
                uncov[current_file]['b'].append((int(parts[0]), parts[1], parts[2]))
        elif current_file and line.startswith('FNDA:'):
            parts = line[5:].split(',', 1)
            if parts[0] == '0':
                uncov[current_file]['fn'].append(parts[1])

for f, data in uncov.items():
    if data.get('b') or data.get('fn'):
        print(f.split('/src/')[-1])
        if data.get('b'):
            print('  Branches:', data['b'])
        if data.get('fn'):
            print('  Fns:', data['fn'])
