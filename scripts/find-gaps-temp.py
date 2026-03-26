import sys

target_files = ['admin-connection-test-card', 'admin-credentials-card', 'mail-verify']
current_file = None
uncov = {}

with open('/Users/soni/work/elitale/coldbirds-app/coverage/lcov.info') as f:
    for line in f:
        line = line.strip()
        if line.startswith('SF:'):
            fname = line[3:]
            current_file = None
            for t in target_files:
                if t in fname:
                    current_file = fname
                    uncov[fname] = {'lines': [], 'branches': [], 'fns': {}}
                    break
        elif current_file:
            if line.startswith('DA:'):
                parts = line[3:].split(',')
                if parts[1] == '0':
                    uncov[current_file]['lines'].append(int(parts[0]))
            elif line.startswith('BRDA:'):
                parts = line[5:].split(',')
                if parts[3] == '0':
                    uncov[current_file]['branches'].append((int(parts[0]), parts[1], parts[2]))
            elif line.startswith('FN:'):
                # FN:linenum,funcname
                parts = line[3:].split(',', 1)
                uncov[current_file]['fns'][parts[1]] = int(parts[0])
            elif line.startswith('FNDA:'):
                # FNDA:count,funcname
                parts = line[5:].split(',', 1)
                if parts[0] == '0':
                    # function never called
                    fname_key = parts[1]
                    pass  # we'll check count=0 at end

# Re-parse for FN/FNDA
current_file = None
fn_data = {}
with open('/Users/soni/work/elitale/coldbirds-app/coverage/lcov.info') as f:
    for line in f:
        line = line.strip()
        if line.startswith('SF:'):
            fname = line[3:]
            current_file = None
            for t in target_files:
                if t in fname:
                    current_file = fname
                    fn_data[fname] = {}
                    break
        elif current_file:
            if line.startswith('FNDA:'):
                parts = line[5:].split(',', 1)
                count = int(parts[0])
                fn_name = parts[1]
                fn_data[current_file][fn_name] = count

for f, data in uncov.items():
    if data['lines'] or data['branches'] or (f in fn_data and any(c == 0 for c in fn_data[f].values())):
        print('\n=== ' + f.split('/src/')[-1] + ' ===')
        if data['lines']:
            print('Uncovered lines:', data['lines'])
        if data['branches']:
            print('Uncovered branches (line,block,branch):', data['branches'])
        if f in fn_data:
            uncov_fns = [(name, data['fns'].get(name, '?')) for name, c in fn_data[f].items() if c == 0]
            if uncov_fns:
                print('Uncovered functions:', uncov_fns)
